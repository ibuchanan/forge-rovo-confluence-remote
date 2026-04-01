import Resolver from "@forge/resolver";
import {
  getConfigurationWithSource,
  getConfigSchema,
  setConfiguration,
} from "./config";
import { exampleAppConfig } from "../config/example-schema";

const resolver = new Resolver();

resolver.define("getText", (req) => {
  console.log(req);
  return "Hello, world!";
});

// Configuration resolvers
resolver.define("getSchema", () => {
  return getConfigSchema(exampleAppConfig);
});

resolver.define("getConfiguration", async () => {
  return getConfigurationWithSource(exampleAppConfig);
});

resolver.define("setConfiguration", async (req) => {
  const { values } = req.payload;
  return setConfiguration(exampleAppConfig, values);
});

export const handler = resolver.getDefinitions();

export const lifecycle = async () => {
  console.log("App lifecycle event triggered");
};
