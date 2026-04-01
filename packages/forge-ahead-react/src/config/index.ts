/**
 * forge-ahead-react/config – configuration UI components.
 *
 * Provides the schema-driven ConfigurationPage component for Forge UI Kit apps,
 * along with its associated prop and label types.
 *
 * Usage:
 *
 *   import { ConfigurationPage } from "forge-ahead-react/config";
 */

export { ConfigurationPage } from "./ConfigurationPage";

export type {
  ConfigValueWithSource,
  ConfigurationPageLabels,
  ConfigurationPageProps,
  // Re-exported from forge-ahead/config for convenience
  ConfigSource,
  SchemaFieldMetadata,
} from "./ConfigurationPage";
