/**
 * Configuration UI component for Forge UI Kit apps.
 *
 * Renders a schema-driven configuration form with:
 *  - Secret fields with show/hide toggles
 *  - Source badges (KV Store / Environment Variable / Not Configured)
 *  - Environment-variable-backed fields shown as read-only
 *  - Fully customisable labels via the `labels` prop
 *
 * The component has no dependency on @forge/bridge or any resolver naming
 * convention. Callers provide async functions for each data operation, making
 * the component testable and reusable across different Forge apps.
 *
 * Types for the data contracts (FieldMetadata, ConfigValueWithSource) are
 * imported from forge-ahead/config so the backend and frontend share the
 * same definitions.
 *
 * @example
 * ```tsx
 * import { invoke } from "@forge/bridge";
 * import { ConfigurationPage } from "forge-ahead-react/config";
 *
 * <ConfigurationPage
 *   getSchema={() => invoke("getSchema")}
 *   getConfig={() => invoke("getConfiguration")}
 *   setConfig={(values) => invoke("setConfiguration", { values })}
 * />
 * ```
 */

import {
  Box,
  Button,
  Form,
  FormFooter,
  FormSection,
  Heading,
  Textfield,
} from "@forge/react";
import type React from "react";
import { useEffect, useState } from "react";

// Import shared type definitions from the forge-ahead backend library so
// the frontend and backend always agree on the data contract.
import type { ConfigSource, SchemaFieldMetadata } from "forge-ahead/config";

// ---------------------------------------------------------------------------
// Re-export the shared types so consumers can use them without importing
// from forge-ahead/config directly.
// ---------------------------------------------------------------------------

export type { ConfigSource, SchemaFieldMetadata };

/** A resolved configuration value together with its source. */
export interface ConfigValueWithSource {
  value: string | null;
  source: ConfigSource;
}

// ---------------------------------------------------------------------------
// Label customisation
// ---------------------------------------------------------------------------

/** Optional overrides for all user-visible strings in the component. */
export interface ConfigurationPageLabels {
  /** Page heading. Default: "App Configuration" */
  title?: string;
  /** Loading state message. Default: "Loading configuration..." */
  loading?: string;
  /** Save button label (idle). Default: "Save Configuration" */
  save?: string;
  /** Save button label (in-progress). Default: "Saving..." */
  saving?: string;
  /** Success message after a save. Default: "✅ Configuration saved successfully!" */
  saveSuccess?: string;
  /** Source badge for KV-stored values. Default: "📦 Stored" */
  sourceKvStore?: string;
  /** Source badge for environment-variable values. Default: "🔧 Environment Variable" */
  sourceEnvironment?: string;
  /** Source badge for unconfigured values. Default: "⚠️ Not Configured" */
  sourceNotConfigured?: string;
  /** Placeholder text for env-var-backed fields (read-only). Default: "Set via environment variable" */
  envPlaceholder?: string;
  /** Show-secret button label. Default: "Show" */
  showSecret?: string;
  /** Hide-secret button label. Default: "Hide" */
  hideSecret?: string;
}

const DEFAULT_LABELS: Required<ConfigurationPageLabels> = {
  title: "App Configuration",
  loading: "Loading configuration...",
  save: "Save Configuration",
  saving: "Saving...",
  saveSuccess: "✅ Configuration saved successfully!",
  sourceKvStore: "📦 Stored",
  sourceEnvironment: "🔧 Environment Variable",
  sourceNotConfigured: "⚠️ Not Configured",
  envPlaceholder: "Set via environment variable",
  showSecret: "Show",
  hideSecret: "Hide",
};

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

export interface ConfigurationPageProps {
  /**
   * Fetch the schema metadata (field names, types, secret flags).
   * Called once on mount.
   */
  getSchema: () => Promise<SchemaFieldMetadata[]>;

  /**
   * Fetch the current configuration values with source information.
   * Called on mount and after each successful save.
   */
  getConfig: () => Promise<Record<string, ConfigValueWithSource>>;

  /**
   * Persist a set of field values.
   * Receives only fields that have non-empty values in the form.
   */
  setConfig: (values: Record<string, string>) => Promise<unknown>;

  /**
   * Optional label overrides. Any labels not provided fall back to the
   * built-in English defaults.
   */
  labels?: ConfigurationPageLabels;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export const ConfigurationPage: React.FC<ConfigurationPageProps> = ({
  getSchema,
  getConfig,
  setConfig,
  labels: labelOverrides,
}) => {
  const labels: Required<ConfigurationPageLabels> = {
    ...DEFAULT_LABELS,
    ...labelOverrides,
  };

  const [schema, setSchema] = useState<SchemaFieldMetadata[]>([]);
  const [configValues, setConfigValues] = useState<
    Record<string, ConfigValueWithSource>
  >({});
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [showSecrets, setShowSecrets] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Load schema and current values on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        setError(null);

        const schemaData = await getSchema();
        setSchema(schemaData);

        const configData = await getConfig();
        setConfigValues(configData);

        // Pre-populate form with current stored/env values
        const initialFormValues: Record<string, string> = {};
        for (const field of schemaData) {
          initialFormValues[field.name] = configData[field.name]?.value ?? "";
        }
        setFormValues(initialFormValues);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load configuration",
        );
      } finally {
        setLoading(false);
      }
    };

    loadData();
    // getSchema and getConfig are expected to be stable module-level
    // references in the host app (defined once, not recreated on render).
    // Including them in deps is correct — if they ever change identity the
    // effect will re-run and reload fresh data, which is the right behaviour.
  }, [getSchema, getConfig]);

  const handleFieldChange = (fieldName: string, value: string) => {
    setFormValues((prev) => ({ ...prev, [fieldName]: value }));
    setSaveSuccess(false);
  };

  const toggleSecretVisibility = (fieldName: string) => {
    setShowSecrets((prev) => ({ ...prev, [fieldName]: !prev[fieldName] }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError(null);
      setSaveSuccess(false);

      // Only persist fields that have a non-empty value
      const valuesToSave: Record<string, string> = {};
      for (const [key, value] of Object.entries(formValues)) {
        if (value.trim() !== "") {
          valuesToSave[key] = value;
        }
      }

      await setConfig(valuesToSave);

      // Reload to pick up the updated source information
      const configData = await getConfig();
      setConfigValues(configData);

      setSaveSuccess(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save configuration",
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Box>
        <Heading size="small">{labels.loading}</Heading>
      </Box>
    );
  }

  const getSourceBadge = (source: ConfigSource) => {
    switch (source) {
      case "kv-store":
        return labels.sourceKvStore;
      case "environment":
        return labels.sourceEnvironment;
      case "not-configured":
        return labels.sourceNotConfigured;
    }
  };

  return (
    <Form onSubmit={handleSave}>
      <FormSection>
        <Heading size="medium">{labels.title}</Heading>

        {schema.map((field) => {
          const source = configValues[field.name]?.source ?? "not-configured";
          const isSecret = field.isSecret;
          const showValue = !isSecret || showSecrets[field.name];

          return (
            <Box key={field.name} xcss={{ marginBottom: "space.200" }}>
              <Heading size="xsmall">
                {field.name}
                {isSecret && " 🔒"}
              </Heading>
              <Box xcss={{ marginBottom: "space.100" }}>
                {getSourceBadge(source)}
              </Box>
              <Textfield
                name={field.name}
                value={formValues[field.name] ?? ""}
                onChange={(e) => handleFieldChange(field.name, e.target.value)}
                type={showValue ? "text" : "password"}
                isDisabled={source === "environment"}
                placeholder={
                  source === "environment"
                    ? labels.envPlaceholder
                    : `Enter ${field.name}`
                }
              />
              {isSecret && (
                <Box xcss={{ marginTop: "space.050" }}>
                  <Button onClick={() => toggleSecretVisibility(field.name)}>
                    {showValue ? labels.hideSecret : labels.showSecret}
                  </Button>
                </Box>
              )}
            </Box>
          );
        })}

        {error && (
          <Box
            xcss={{
              padding: "space.200",
              backgroundColor: "color.background.danger",
            }}
          >
            <Heading size="xsmall">Error: {error}</Heading>
          </Box>
        )}

        {saveSuccess && (
          <Box
            xcss={{
              padding: "space.200",
              backgroundColor: "color.background.success",
            }}
          >
            <Heading size="xsmall">{labels.saveSuccess}</Heading>
          </Box>
        )}
      </FormSection>

      <FormFooter>
        <Button type="submit" appearance="primary" isDisabled={saving}>
          {saving ? labels.saving : labels.save}
        </Button>
      </FormFooter>
    </Form>
  );
};
