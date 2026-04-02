/**
 * Forge resolver definitions for the remote Confluence configuration UI.
 *
 * Wires the forge-ahead/config functions into @forge/resolver so the
 * ConfigurationPage frontend component can get/set configuration values.
 *
 * MUST only be imported from backend code (not frontend bundles).
 */

import Resolver, { type Request } from "@forge/resolver";
import {
  createForgeKvsStore,
  getAllConfigValuesWithSource,
  getSchemaMetadata,
  setConfigValues,
} from "forge-ahead/config";
import { confluenceRemoteConfig } from "./schema";

const store = createForgeKvsStore();

const resolver = new Resolver();

resolver.define("getSchema", () => {
  return getSchemaMetadata(confluenceRemoteConfig);
});

resolver.define("getConfiguration", async () => {
  return getAllConfigValuesWithSource(confluenceRemoteConfig, store);
});

resolver.define(
  "setConfiguration",
  async (req: Request<{ values: Record<string, string> }>) => {
    const { values } = req.payload;
    await setConfigValues(confluenceRemoteConfig, values, store);
    return getAllConfigValuesWithSource(confluenceRemoteConfig, store);
  },
);

export const configHandler = resolver.getDefinitions();
