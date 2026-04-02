/**
 * Frontend-to-Manifest validation tests
 *
 * Validates the contract between frontend code and manifest declarations:
 * - All frontend invoke() calls correspond to manifest-declared functions or resolver definitions
 * - Manifest handlers have matching exports in backend entry points
 * - Handler functions follow correct export patterns
 * - Queue consumers and extensions are properly declared
 * - Module resolver configuration is correct
 *
 * @see {@link https://developer.atlassian.com/platform/forge/manifest-reference/|Manifest reference}
 * @see {@link https://developer.atlassian.com/platform/forge/apis-reference/ui-api-bridge/invoke/|Forge bridge invoke}
 * @see {@link https://developer.atlassian.com/platform/forge/runtime-reference/forge-resolver/|Forge resolver}
 */

import { join } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

import { getLineNumber, parseSourceFile } from "./ast-helpers";
import { directoryExists, getAllTypeScriptFiles } from "./filesystem-helpers";
import {
  getModuleResolvers,
  getProjectPaths,
  loadManifest,
} from "./manifest-helpers";

const INVOKE_FUNCTION_NAME = "invoke";
const RESOLVER_DEFINE_FUNCTION_NAME = "define";
const RESOLVER_GET_DEFINITIONS_NAME = "getDefinitions";

type InvokeCall = {
  functionName: string;
  line: number;
};

function findInvokeCalls(sourceFile: ts.SourceFile): InvokeCall[] {
  const results: InvokeCall[] = [];

  function visit(node: ts.Node) {
    if (ts.isCallExpression(node)) {
      const callName = getCallName(node.expression);

      if (callName === INVOKE_FUNCTION_NAME) {
        const [firstArg] = node.arguments;
        if (firstArg && ts.isStringLiteral(firstArg)) {
          results.push({
            functionName: firstArg.text,
            line: getLineNumber(sourceFile, node),
          });
        }
      }
    }

    ts.forEachChild(node, visit);
  }

  visit(sourceFile);
  return results;
}

function findResolverDefinitions(sourceFile: ts.SourceFile): Set<string> {
  const results = new Set<string>();

  function visit(node: ts.Node) {
    if (ts.isCallExpression(node)) {
      const callName = getCallName(node.expression);

      if (callName === RESOLVER_DEFINE_FUNCTION_NAME) {
        const [firstArg] = node.arguments;
        if (firstArg && ts.isStringLiteral(firstArg)) {
          results.add(firstArg.text);
        }
      }
    }

    ts.forEachChild(node, visit);
  }

  visit(sourceFile);
  return results;
}

function isResolverDefinitionsExport(
  sourceFile: ts.SourceFile,
  exportName: string,
): boolean {
  for (const statement of sourceFile.statements) {
    if (!isExportedStatement(statement)) {
      continue;
    }

    if (ts.isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations) {
        if (!ts.isIdentifier(declaration.name)) {
          continue;
        }

        if (declaration.name.text !== exportName) {
          continue;
        }

        const initializer = declaration.initializer;
        if (initializer && ts.isCallExpression(initializer)) {
          const callName = getCallName(initializer.expression);
          if (callName === RESOLVER_GET_DEFINITIONS_NAME) {
            return true;
          }
        }
      }
    }
  }

  return false;
}

function findExportedNames(sourceFile: ts.SourceFile): Set<string> {
  const results = new Set<string>();

  for (const statement of sourceFile.statements) {
    if (!isExportedStatement(statement)) {
      if (ts.isExportDeclaration(statement)) {
        const exportClause = statement.exportClause;
        if (exportClause && ts.isNamedExports(exportClause)) {
          for (const element of exportClause.elements) {
            results.add(element.name.text);
          }
        }
      }

      continue;
    }

    if (ts.isFunctionDeclaration(statement) && statement.name) {
      results.add(statement.name.text);
      continue;
    }

    if (ts.isClassDeclaration(statement) && statement.name) {
      results.add(statement.name.text);
      continue;
    }

    if (ts.isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations) {
        if (ts.isIdentifier(declaration.name)) {
          results.add(declaration.name.text);
        }
      }
    }
  }

  return results;
}

function findExportedFunctionNames(sourceFile: ts.SourceFile): string[] {
  return Array.from(findExportedNames(sourceFile));
}

function isExportedStatement(statement: ts.Statement): boolean {
  return Boolean(
    ts.getCombinedModifierFlags(statement as ts.Declaration) &
      ts.ModifierFlags.Export,
  );
}

function getCallName(expression: ts.Expression): string | null {
  if (ts.isIdentifier(expression)) {
    return expression.text;
  }

  if (ts.isPropertyAccessExpression(expression)) {
    return expression.name.text;
  }

  return null;
}

describe("Frontend Invoke Validation", () => {
  const projectRoot = process.cwd();

  it("should declare all invoked functions in manifest.yml or module resolver", () => {
    const frontendPath = join(projectRoot, "src/frontend");

    // Skip test if no frontend code exists (backend-only apps)
    if (!directoryExists(frontendPath)) {
      expect(true).toBe(true); // No frontend = test passes by definition
      return;
    }

    const manifest = loadManifest();

    // Get the function definitions from manifest (under modules.function)
    const functions = manifest.modules.function || [];
    expect(functions).toBeDefined();

    const declaredFunctions = functions.map((f) => f.key);

    // Also check if functions are defined in the module's resolver
    const resolversPath = join(projectRoot, "src/config/resolver.ts");
    const resolversSource = parseSourceFile(resolversPath);

    // Get invoked functions from all frontend files
    const frontendFiles = getAllTypeScriptFiles(frontendPath);
    const invokeCalls = frontendFiles.flatMap((frontendPath) =>
      findInvokeCalls(parseSourceFile(frontendPath)),
    );

    // Check that all invoked functions are either:
    // 1. Declared as standalone functions in manifest.yml
    // 2. Defined in a resolver that's used by the module
    const missingFunctions: string[] = [];
    const resolverDefinitions = findResolverDefinitions(resolversSource);

    for (const invoked of invokeCalls) {
      const inManifest = declaredFunctions.includes(invoked.functionName);
      const inResolver = resolverDefinitions.has(invoked.functionName);

      if (!inManifest && !inResolver) {
        missingFunctions.push(`${invoked.functionName} (line ${invoked.line})`);
      }
    }

    expect(
      missingFunctions,
      `Frontend invokes the following functions that are NOT declared in manifest.yml or in a resolver: ${missingFunctions.join(", ")}. ` +
        `Manifest functions: ${declaredFunctions.join(", ")}`,
    ).toEqual([]);
  });

  it("should validate that all manifest-referenced backend functions are exported from their handler files", () => {
    const manifest = loadManifest();
    const missingExports: string[] = [];

    /**
     * Resolve a handler string to { filePath, exportName }.
     * Supports two forms:
     *   "index.confluenceCqlSearch"      → src/index.ts  + confluenceCqlSearch
     *   "config/resolver.configHandler"  → src/config/resolver.ts + configHandler
     */
    function resolveHandler(handler: string): {
      filePath: string;
      exportName: string;
    } {
      const lastDot = handler.lastIndexOf(".");
      const modulePart = handler.substring(0, lastDot);
      const exportName = handler.substring(lastDot + 1);
      const filePath = `src/${modulePart}.ts`;
      return { filePath, exportName };
    }

    // Check all function declarations - each has an explicit handler string
    const declaredFunctions = manifest.modules.function || [];
    for (const func of declaredFunctions) {
      const { filePath, exportName } = resolveHandler(func.handler);
      const absolutePath = join(projectRoot, filePath);
      const source = parseSourceFile(absolutePath);
      const exportedNames = findExportedFunctionNames(source);
      if (!exportedNames.includes(exportName)) {
        missingExports.push(
          `Function "${func.key}" (handler: ${func.handler}) is declared in manifest but "${exportName}" is not exported from ${filePath}`,
        );
      }
    }

    // Check Rovo action module functions (action.function is a function KEY,
    // which resolves via the function module to the actual handler)
    const actions = manifest.modules.action || [];
    for (const action of actions) {
      const functionDef = declaredFunctions.find(
        (f) => f.key === action.function,
      );
      if (!functionDef) {
        missingExports.push(
          `Rovo action "${action.key}" references function key "${action.function}" which is not declared in manifest modules.function`,
        );
        continue;
      }
      const { filePath, exportName } = resolveHandler(functionDef.handler);
      const absolutePath = join(projectRoot, filePath);
      const source = parseSourceFile(absolutePath);
      const exportedNames = findExportedFunctionNames(source);
      if (!exportedNames.includes(exportName)) {
        missingExports.push(
          `Rovo action "${action.key}" → function "${functionDef.key}" (handler: ${functionDef.handler}) — "${exportName}" is not exported from ${filePath}`,
        );
      }
    }

    expect(
      missingExports,
      missingExports.length > 0
        ? `The following manifest-declared functions are missing exports:\n${missingExports.join("\n")}`
        : undefined,
    ).toEqual([]);
  });

  it("should validate module resolver configuration", () => {
    const paths = getProjectPaths();
    const manifest = loadManifest();

    // Check if there are any modules with a 'resolver' property
    // These are special cases that expect Resolver instances
    const assetsImportTypes = getModuleResolvers(manifest);

    if (assetsImportTypes && assetsImportTypes.length > 0) {
      const resolversSource = parseSourceFile(paths.resolversIndex);

      for (const module of assetsImportTypes) {
        if (module.resolver) {
          const resolverFunction = module.resolver.function;

          // This function should be exported as a Resolver instance
          expect(
            isResolverDefinitionsExport(resolversSource, resolverFunction),
            `Module resolver '${resolverFunction}' should be exported as a Resolver instance (e.g., export const ${resolverFunction} = resolver.getDefinitions()). ` +
              `Module resolvers are different from invoke() handlers and require Resolver instances.`,
          ).toBe(true);
        }
      }
    }
  });
});
