/**
 * Backend resolver functions for configuration management
 * Handles getting/setting configuration values with schema validation
 */

import {
  getAllConfigValues,
  getAllConfigValuesWithSource,
  getConfigValue,
} from "../config/resolver";
import type { Schema } from "../config/schema";
import { setConfigValue } from "../config/storage";

/**
 * Get all configuration values for a given schema
 * Returns values from KV storage or environment variables
 */
export async function getConfiguration(schema: Schema) {
  return getAllConfigValues(schema);
}

/**
 * Get all configuration values with source information
 * Useful for debugging or UI that shows where values come from
 */
export async function getConfigurationWithSource(schema: Schema) {
  return getAllConfigValuesWithSource(schema);
}

/**
 * Get a single configuration value
 */
export async function getSingleConfigValue(schema: Schema, fieldName: string) {
  const value = await getConfigValue(schema, fieldName);
  return { value };
}

/**
 * Set configuration values
 * Only updates KV storage, does not affect environment variables
 *
 * @param schema The configuration schema
 * @param values Object with field names and values to set
 */
export async function setConfiguration(
  schema: Schema,
  values: Record<string, string>,
) {
  const results: Record<string, string | null> = {};

  // Validate and set all values
  for (const [fieldName, value] of Object.entries(values)) {
    // Validate field exists in schema
    if (!schema.fields[fieldName]) {
      throw new Error(`Field '${fieldName}' not found in schema`);
    }

    // Validate value is a string
    if (typeof value !== "string") {
      throw new Error(`Value for field '${fieldName}' must be a string`);
    }

    // Get secret status from schema
    const isSecret = schema.fields[fieldName].isSecret;

    // Store the value
    await setConfigValue(fieldName, value, isSecret);
    results[fieldName] = value;
  }

  return { saved: results };
}

/**
 * Get schema metadata for UI rendering
 */
export function getConfigSchema(schema: Schema) {
  return Object.entries(schema.fields).map(([name, field]) => ({
    name,
    type: field.type,
    isSecret: field.isSecret,
  }));
}
