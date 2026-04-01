/**
 * Barrel smoke tests for forge-ahead-react/config.
 *
 * These tests verify that all public symbols are correctly exported from the
 * package entry point. They do not render the component (that would require a
 * DOM environment and @forge/react mocks) — they just assert that imports
 * resolve and that exported values have the expected types/shapes.
 */

import { describe, expect, it, vi } from "vitest";

// ---------------------------------------------------------------------------
// Mock @forge/react before importing the component.
//
// @forge/react (and its transitive dep @forge/bridge) connects to the Atlassian
// bridge at import time, which fails outside a real Forge UI Kit environment.
// We replace every UI Kit component with a no-op function so the module graph
// resolves cleanly without any bridge/window calls.
// ---------------------------------------------------------------------------

vi.mock("@forge/react", () => {
  const noop = () => null;
  return {
    Box: noop,
    Button: noop,
    Form: noop,
    FormFooter: noop,
    FormSection: noop,
    Heading: noop,
    Textfield: noop,
    useEffect: (fn: () => void) => fn(),
    useState: <T>(initial: T) => [initial, () => {}],
  };
});

// ---------------------------------------------------------------------------
// Import everything the package promises to export
// ---------------------------------------------------------------------------

import { ConfigurationPage } from "../../src/config/index";

import type {
  ConfigSource,
  ConfigValueWithSource,
  ConfigurationPageLabels,
  ConfigurationPageProps,
  SchemaFieldMetadata,
} from "../../src/config/index";

// ---------------------------------------------------------------------------
// Smoke tests
// ---------------------------------------------------------------------------

describe("forge-ahead-react/config barrel exports", () => {
  it("exports ConfigurationPage as a function (React component)", () => {
    expect(typeof ConfigurationPage).toBe("function");
  });

  it("ConfigValueWithSource type accepts valid source values", () => {
    // Type-level check — if this compiles the type is correct
    const kvStore: ConfigValueWithSource = {
      value: "hello",
      source: "kv-store",
    };
    const env: ConfigValueWithSource = {
      value: "hello",
      source: "environment",
    };
    const notConfigured: ConfigValueWithSource = {
      value: null,
      source: "not-configured",
    };

    expect(kvStore.source).toBe("kv-store");
    expect(env.source).toBe("environment");
    expect(notConfigured.value).toBeNull();
  });

  it("SchemaFieldMetadata type has the expected shape", () => {
    const field: SchemaFieldMetadata = { name: "apiKey", isSecret: true };
    expect(field.name).toBe("apiKey");
    expect(field.isSecret).toBe(true);
  });

  it("ConfigurationPageLabels type accepts partial overrides", () => {
    // Verify the type allows partial labels (all fields are optional)
    const labels: ConfigurationPageLabels = {
      title: "My App Settings",
      save: "Apply",
    };
    expect(labels.title).toBe("My App Settings");
    expect(labels.saving).toBeUndefined();
  });

  it("ConfigurationPageProps type has the correct function signatures", () => {
    // Verify the props type is structurally correct by constructing a valid
    // props object (compile-time check)
    const props: ConfigurationPageProps = {
      getSchema: async () => [],
      getConfig: async () => ({}),
      setConfig: async (_values: Record<string, string>) => undefined,
    };
    expect(typeof props.getSchema).toBe("function");
    expect(typeof props.getConfig).toBe("function");
    expect(typeof props.setConfig).toBe("function");
  });

  it("ConfigSource type accepts all valid literal values", () => {
    const sources: ConfigSource[] = [
      "kv-store",
      "environment",
      "not-configured",
    ];
    expect(sources).toHaveLength(3);
  });
});
