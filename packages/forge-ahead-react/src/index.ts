/**
 * forge-ahead-react – root export.
 *
 * Re-exports all UI Kit components provided by this package.
 * For tree-shaking, prefer importing from the specific sub-entry points
 * (e.g. `forge-ahead-react/config`) rather than this root.
 */

export { ConfigurationPage } from "./config/ConfigurationPage";

export type {
  ConfigValueWithSource,
  ConfigurationPageLabels,
  ConfigurationPageProps,
  ConfigSource,
  SchemaFieldMetadata,
} from "./config/ConfigurationPage";
