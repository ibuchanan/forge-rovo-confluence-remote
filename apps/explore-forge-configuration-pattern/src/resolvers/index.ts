import Resolver from "@forge/resolver";
import {
  createForgeKvsStore,
  getAllConfigValuesWithSource,
  getSchemaMetadata,
  setConfigValues,
} from "forge-ahead/config";
import { exampleAppConfig } from "../config/example-schema";

// A single shared store instance for this resolver module.
// createForgeKvsStore() is cheap to call but we create it once for clarity.
const store = createForgeKvsStore();

const resolver = new Resolver();

resolver.define("getText", (req) => {
  console.log(req);
  return "Hello, world!";
});

// Configuration resolvers
resolver.define("getSchema", () => {
  // Returns SchemaFieldMetadata[] — matches what ConfigurationPage expects
  return getSchemaMetadata(exampleAppConfig);
});

resolver.define("getConfiguration", async () => {
  // Returns Record<string, ConfigValueWithSource> — matches ConfigurationPage
  return getAllConfigValuesWithSource(exampleAppConfig, store);
});

resolver.define("setConfiguration", async (req) => {
  const { values } = req.payload as { values: Record<string, string> };
  await setConfigValues(exampleAppConfig, values, store);
  // Return updated values so the frontend can refresh source badges
  return getAllConfigValuesWithSource(exampleAppConfig, store);
});

export const handler = resolver.getDefinitions();

export const lifecycle = async () => {
  console.log("App lifecycle event triggered");
};
