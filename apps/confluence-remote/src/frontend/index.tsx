/**
 * Frontend entrypoint for the remote Confluence configuration page.
 *
 * Renders the schema-driven ConfigurationPage from forge-ahead-react,
 * wired to the config resolvers via @forge/bridge invoke().
 *
 * This file owns the @forge/bridge dependency — ConfigurationPage itself
 * has no direct dependency on invoke(), keeping it reusable and testable.
 */

import { invoke } from "@forge/bridge";
import ForgeReconciler from "@forge/react";
import type {
  ConfigValueWithSource,
  SchemaFieldMetadata,
} from "forge-ahead-react/config";
import { ConfigurationPage } from "forge-ahead-react/config";
import React from "react";

const getSchema = () => invoke<SchemaFieldMetadata[]>("getSchema");

const getConfig = () =>
  invoke<Record<string, ConfigValueWithSource>>("getConfiguration");

const setConfig = (values: Record<string, string>) =>
  invoke("setConfiguration", { values });

const App = () => (
  <ConfigurationPage
    getSchema={getSchema}
    getConfig={getConfig}
    setConfig={setConfig}
    labels={{
      title: "Remote Confluence Configuration",
      saveSuccess: "✅ Remote Confluence configuration saved!",
    }}
  />
);

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
