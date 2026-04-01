/**
 * Configuration resolver with environment variable and KV storage support
 * Priority: KV Storage > Environment Variables > undefined
 */

import type { Schema } from "./schema";
import { getFieldNames } from "./schema";
import { getStorageValue } from "./storage";

/**
 * Convert field name to environment variable name
 * Example: apiKey -> FORGE_API_KEY
 */
function fieldNameToEnvVar(fieldName: string): string {
  return `FORGE_${fieldName.replace(/([A-Z])/g, "_$1").toUpperCase()}`;
}

/**
 * Get a single configuration value
 * Priority: KV Storage > Environment Variables > undefined
 *
 * @param schema The configuration schema
 * @param fieldName The field name to retrieve
 * @returns The configuration value, or undefined if not found
 */
export async function getConfigValue(
  schema: Schema,
  fieldName: string,
): Promise<string | undefined> {
  // Validate field exists in schema
  if (!schema.fields[fieldName]) {
    throw new Error(`Field '${fieldName}' not found in schema`);
  }

  // Try to get from KV storage first
  const storedValue = await getStorageValue(fieldName);
  if (storedValue !== undefined) {
    return storedValue;
  }

  // Fall back to environment variable
  const envVarName = fieldNameToEnvVar(fieldName);
  const envValue = process.env[envVarName];
  if (envValue !== undefined) {
    return envValue;
  }

  return undefined;
}

/**
 * Get all configuration values for a schema
 * Returns all fields from the schema with their values (or null if not configured)
 *
 * @param schema The configuration schema
 * @returns Object with all field values
 */
export async function getAllConfigValues(
  schema: Schema,
): Promise<Record<string, string | null>> {
  const fieldNames = getFieldNames(schema);
  const values: Record<string, string | null> = {};

  // Use Promise.all for parallel resolution
  const results = await Promise.all(
    fieldNames.map(async (fieldName) => {
      const value = await getConfigValue(schema, fieldName);
      return { fieldName, value: value ?? null };
    }),
  );

  for (const result of results) {
    values[result.fieldName] = result.value;
  }

  return values;
}

/**
 * Get configuration with source information
 * Useful for UI to show where a value came from
 *
 * @param schema The configuration schema
 * @param fieldName The field name to retrieve
 * @returns Object with value and source (kv-store, environment, or not-configured)
 */
export async function getConfigValueWithSource(
  schema: Schema,
  fieldName: string,
): Promise<{
  value: string | null;
  source: "kv-store" | "environment" | "not-configured";
}> {
  // Validate field exists in schema
  if (!schema.fields[fieldName]) {
    throw new Error(`Field '${fieldName}' not found in schema`);
  }

  // Check KV storage first
  const storedValue = await getStorageValue(fieldName);
  if (storedValue !== undefined) {
    return { value: storedValue, source: "kv-store" };
  }

  // Check environment variable
  const envVarName = fieldNameToEnvVar(fieldName);
  const envValue = process.env[envVarName];
  if (envValue !== undefined) {
    return { value: envValue, source: "environment" };
  }

  return { value: null, source: "not-configured" };
}

/**
 * Get all configuration values with source information
 *
 * @param schema The configuration schema
 * @returns Object mapping field names to values with sources
 */
export async function getAllConfigValuesWithSource(schema: Schema): Promise<
  Record<
    string,
    {
      value: string | null;
      source: "kv-store" | "environment" | "not-configured";
    }
  >
> {
  const fieldNames = getFieldNames(schema);
  const values: Record<
    string,
    {
      value: string | null;
      source: "kv-store" | "environment" | "not-configured";
    }
  > = {};

  // Use Promise.all for parallel resolution
  const results = await Promise.all(
    fieldNames.map(async (fieldName) => {
      const valueWithSource = await getConfigValueWithSource(schema, fieldName);
      return { fieldName, valueWithSource };
    }),
  );

  for (const result of results) {
    values[result.fieldName] = result.valueWithSource;
  }

  return values;
}
