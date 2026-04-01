import { invoke } from "@forge/bridge";
import ForgeReconciler from "@forge/react";
import type {
  ConfigValueWithSource,
  SchemaFieldMetadata,
} from "forge-ahead-react/config";
import { ConfigurationPage } from "forge-ahead-react/config";
import React from "react";

// ---------------------------------------------------------------------------
// Resolver bindings
//
// @forge/bridge's invoke() is wired here – at the app entrypoint – rather
// than inside ConfigurationPage itself. This keeps the component free from
// any Forge-specific runtime dependency and makes it straightforward to test
// or reuse with a different transport (e.g. a mock in tests).
// ---------------------------------------------------------------------------

const getSchema = () => invoke<SchemaFieldMetadata[]>("getSchema");

const getConfig = () =>
  invoke<Record<string, ConfigValueWithSource>>("getConfiguration");

const setConfig = (values: Record<string, string>) =>
  invoke("setConfiguration", { values });

// ---------------------------------------------------------------------------
// App root
// ---------------------------------------------------------------------------

const App = () => (
  <ConfigurationPage
    getSchema={getSchema}
    getConfig={getConfig}
    setConfig={setConfig}
  />
);

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
