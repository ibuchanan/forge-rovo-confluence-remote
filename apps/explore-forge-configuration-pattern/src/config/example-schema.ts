/**
 * Example configuration schema
 * This demonstrates how to define a configuration schema for your app
 * using the forge-ahead/config schema builder.
 */

import { fc } from "forge-ahead/config";

/**
 * Example app configuration schema.
 * Replace this with your actual configuration needs.
 */
export const exampleAppConfig = fc.object({
  apiKey: fc.secret().string(),
  baseUrl: fc.string(),
  timeout: fc.string(),
});
