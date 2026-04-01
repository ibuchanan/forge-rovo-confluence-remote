/**
 * Forge Config (fc) - Schema builder for configuration management
 * Provides a Zod-like API for defining configuration schemas with support for secrets
 */

type FieldType = "string";

interface BaseField {
  type: FieldType;
  isSecret: boolean;
}

interface StringField extends BaseField {
  type: "string";
}

type Field = StringField;

export interface Schema {
  fields: Record<string, Field>;
}

class StringBuilder {
  private secret: boolean = false;

  constructor(secret: boolean = false) {
    this.secret = secret;
  }

  string(): StringField {
    return {
      type: "string",
      isSecret: this.secret,
    };
  }
}

class SecretBuilder {
  string(): StringField {
    return {
      type: "string",
      isSecret: true,
    };
  }
}

class SchemaBuilder {
  object(fields: Record<string, Field>): Schema {
    return {
      fields,
    };
  }

  string(): StringField {
    return new StringBuilder(false).string();
  }

  secret(): SecretBuilder {
    return new SecretBuilder();
  }
}

/**
 * fc - Forge Config schema builder
 * Usage:
 *   const config = fc.object({
 *     apiKey: fc.secret().string(),
 *     baseUrl: fc.string(),
 *   });
 */
export const fc = new SchemaBuilder();

/**
 * Get all field names from a schema
 */
export function getFieldNames(schema: Schema): string[] {
  return Object.keys(schema.fields);
}

/**
 * Check if a field is marked as secret
 */
export function isSecretField(schema: Schema, fieldName: string): boolean {
  return schema.fields[fieldName]?.isSecret ?? false;
}

/**
 * Get metadata about all fields in a schema for UI rendering
 */
export function getSchemaMetadata(schema: Schema) {
  return Object.entries(schema.fields).map(([name, field]) => ({
    name,
    type: field.type,
    isSecret: field.isSecret,
  }));
}
