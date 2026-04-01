/**
 * Configuration UI component
 * Renders a form from schema metadata with support for secrets
 */

import { invoke } from "@forge/bridge";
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

interface FieldMetadata {
  name: string;
  type: string;
  isSecret: boolean;
}

interface ConfigValueWithSource {
  value: string | null;
  source: "kv-store" | "environment" | "not-configured";
}

interface ConfigurationPageProps {
  /** The name of the resolver that handles getSchema */
  getSchemaResolver: string;
  /** The name of the resolver that handles getConfiguration */
  getConfigResolver: string;
  /** The name of the resolver that handles setConfiguration */
  setConfigResolver: string;
}

export const ConfigurationPage: React.FC<ConfigurationPageProps> = ({
  getSchemaResolver,
  getConfigResolver,
  setConfigResolver,
}) => {
  const [schema, setSchema] = useState<FieldMetadata[]>([]);
  const [configValues, setConfigValues] = useState<
    Record<string, ConfigValueWithSource>
  >({});
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [showSecrets, setShowSecrets] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Load schema and configuration on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Load schema metadata
        const schemaData = await invoke<FieldMetadata[]>(getSchemaResolver);
        setSchema(schemaData);

        // Load current configuration values with source info
        const configData =
          await invoke<Record<string, ConfigValueWithSource>>(
            getConfigResolver,
          );
        setConfigValues(configData);

        // Initialize form values with current config
        const initialFormValues: Record<string, string> = {};
        for (const field of schemaData) {
          initialFormValues[field.name] = configData[field.name]?.value || "";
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
  }, [getSchemaResolver, getConfigResolver]);

  const handleFieldChange = (fieldName: string, value: string) => {
    setFormValues((prev) => ({
      ...prev,
      [fieldName]: value,
    }));
    setSaveSuccess(false);
  };

  const toggleSecretVisibility = (fieldName: string) => {
    setShowSecrets((prev) => ({
      ...prev,
      [fieldName]: !prev[fieldName],
    }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError(null);
      setSaveSuccess(false);

      // Only save fields that have values
      const valuesToSave: Record<string, string> = {};
      for (const [key, value] of Object.entries(formValues)) {
        if (value.trim() !== "") {
          valuesToSave[key] = value;
        }
      }

      await invoke(setConfigResolver, { values: valuesToSave });

      // Reload configuration to get updated source information
      const configData =
        await invoke<Record<string, ConfigValueWithSource>>(getConfigResolver);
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
        <Heading size="small">Loading configuration...</Heading>
      </Box>
    );
  }

  const getSourceBadge = (source: string) => {
    switch (source) {
      case "kv-store":
        return "📦 Stored";
      case "environment":
        return "🔧 Environment Variable";
      case "not-configured":
        return "⚠️ Not Configured";
      default:
        return "";
    }
  };

  return (
    <Form onSubmit={handleSave}>
      <FormSection>
        <Heading size="medium">App Configuration</Heading>

        {schema.map((field) => {
          const source = configValues[field.name]?.source || "not-configured";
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
                value={formValues[field.name] || ""}
                onChange={(e) => handleFieldChange(field.name, e.target.value)}
                type={showValue ? "text" : "password"}
                isDisabled={source === "environment"}
                placeholder={
                  source === "environment"
                    ? "Set via environment variable"
                    : `Enter ${field.name}`
                }
              />
              {isSecret && (
                <Box xcss={{ marginTop: "space.050" }}>
                  <Button onClick={() => toggleSecretVisibility(field.name)}>
                    {showValue ? "Hide" : "Show"}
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
            <Heading size="xsmall">
              ✅ Configuration saved successfully!
            </Heading>
          </Box>
        )}
      </FormSection>

      <FormFooter>
        <Button type="submit" appearance="primary" isDisabled={saving}>
          {saving ? "Saving..." : "Save Configuration"}
        </Button>
      </FormFooter>
    </Form>
  );
};
