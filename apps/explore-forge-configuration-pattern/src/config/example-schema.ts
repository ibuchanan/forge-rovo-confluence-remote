/**
 * Example configuration schema
 * This demonstrates how to define a configuration schema for your app
 */

import { fc } from "./schema";

/**
 * Example app configuration schema
 * Replace this with your actual configuration needs
 */
export const exampleAppConfig = fc.object({
  apiKey: fc.secret().string(),
  baseUrl: fc.string(),
  timeout: fc.string(),
});
