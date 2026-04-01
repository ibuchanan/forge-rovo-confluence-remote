import ForgeReconciler from "@forge/react";
import React from "react";
import { ConfigurationPage } from "./ConfigurationPage";

const App = () => {
  return (
    <ConfigurationPage
      getSchemaResolver="getSchema"
      getConfigResolver="getConfiguration"
      setConfigResolver="setConfiguration"
    />
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
