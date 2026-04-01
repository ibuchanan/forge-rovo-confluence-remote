/**
 * Storage layer for configuration values
 * Uses Forge's KV storage with app scope
 * Secrets are stored with a prefix for identification
 *
 * NOTE: This module should only be imported and used from backend resolvers
 * where the storage API has proper authorization context
 */

import { kvs, WhereConditions } from "@forge/kvs";

const SECRET_PREFIX = "secret:";
const CONFIG_PREFIX = "config:";

/**
 * Store a configuration value
 * Secrets are stored with a prefix to identify them for encryption
 */
export async function setConfigValue(
  key: string,
  value: string,
  isSecret: boolean,
): Promise<void> {
  const storageKey = `${CONFIG_PREFIX}${key}`;
  const storageValue = isSecret ? `${SECRET_PREFIX}${value}` : value;
  await kvs.set(storageKey, storageValue);
}

/**
 * Get a configuration value
 * Automatically decrypts secrets (removes prefix)
 */
export async function getStorageValue(
  key: string,
): Promise<string | undefined> {
  const storageKey = `${CONFIG_PREFIX}${key}`;
  const value = await kvs.get(storageKey);

  if (typeof value !== "string") {
    return undefined;
  }

  // If it's a secret, strip the prefix
  if (value.startsWith(SECRET_PREFIX)) {
    return value.substring(SECRET_PREFIX.length);
  }

  return value;
}

/**
 * Delete a configuration value
 */
export async function deleteConfigValue(key: string): Promise<void> {
  const storageKey = `${CONFIG_PREFIX}${key}`;
  await kvs.delete(storageKey);
}

/**
 * Check if a value exists in storage
 * MUST be called from a resolver with asApp() context
 */
export async function hasConfigValue(key: string): Promise<boolean> {
  const value = await getStorageValue(key);
  return value !== undefined;
}

/**
 * List all configuration keys (without the prefix)
 */
export async function listConfigKeys(): Promise<string[]> {
  // Query items that start with CONFIG_PREFIX
  const results = await kvs
    .query()
    .where("key", WhereConditions.beginsWith(CONFIG_PREFIX))
    .getMany();

  return results.results.map((item) =>
    item.key.substring(CONFIG_PREFIX.length),
  );
}
