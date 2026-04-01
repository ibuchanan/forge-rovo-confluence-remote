# Configuration Utility

This Forge app includes a schema-driven configuration utility that provides a unified approach to managing configuration values across development and production environments.

## Key Features

- **Schema-driven**: Define your configuration with a simple, type-safe schema
- **Environment variable support**: Start with env vars, migrate to UI as needed
- **Automatic fallback**: KV Store → Environment Variables → undefined
- **Secret management**: Built-in UI for sensitive values with show/hide toggles
- **Type-safe**: Full TypeScript support with type inference

## Quick Start

### 1. Define Your Schema

Edit `src/config/example-schema.ts`:

```typescript
import { fc } from "./schema";

export const appConfig = fc.object({
  apiKey: fc.secret().string(),    // Secret field with masked UI
  baseUrl: fc.string(),            // Regular text field
  timeout: fc.string(),            // All values stored as strings
});
```

### 2. Access Configuration Values

From backend resolvers or functions:

```typescript
import { getConfigValue } from "../config/resolver";
import { appConfig } from "../config/example-schema";

// Get a single value
const apiKey = await getConfigValue(appConfig, 'apiKey');

// Get all values
const allConfig = await getAllConfigValues(appConfig);
```

### 3. Set Values via Environment Variables

During development, use environment variables:

```bash
export FORGE_API_KEY="your-secret-key"
export FORGE_BASE_URL="https://api.example.com"
export FORGE_TIMEOUT="30000"
```

Convention: `FORGE_` prefix + UPPER_SNAKE_CASE of field name

### 4. Migrate to UI Storage

Once deployed, use the admin page UI to:
- View current configuration values
- See the source (KV Store vs Environment Variable)
- Update values (saves to Forge KV storage)
- Manage secrets with show/hide toggles

## Architecture

### Schema API (`src/config/schema.ts`)
- `fc.string()` - Regular text field
- `fc.secret().string()` - Secret field (encrypted storage, masked UI)

### Storage Layer (`src/config/storage.ts`)
- Uses Forge KV storage with app scope
- Secrets stored with prefix for identification
- No explicit permissions needed (built-in)

### Configuration Resolver (`src/config/resolver.ts`)
- `getConfigValue(schema, fieldName)` - Get single value with fallback
- `getAllConfigValues(schema)` - Get all values
- `getConfigValueWithSource(schema, fieldName)` - Get value + source info

### Backend Resolvers (`src/resolvers/config.ts`)
- Wired into Forge resolver for frontend access
- Schema validation on all operations

### Frontend UI (`src/frontend/ConfigurationPage.tsx`)
- Automatic form generation from schema
- Source indicators (KV Store, Environment, Not Configured)
- Secret fields with show/hide toggles
- Environment variables are read-only in UI

## Example: Adding a New Config Field

1. **Update the schema**:
```typescript
export const appConfig = fc.object({
  apiKey: fc.secret().string(),
  baseUrl: fc.string(),
  timeout: fc.string(),
  retryCount: fc.string(),  // New field
});
```

2. **Use it in your code**:
```typescript
const retryCount = await getConfigValue(appConfig, 'retryCount');
```

3. **Set via env var (optional)**:
```bash
export FORGE_RETRY_COUNT="3"
```

4. **Or use the UI**: Deploy and configure via the admin page

## Migration Path

1. **Development**: Use environment variables
   - Fast iteration
   - No UI needed
   - Version controlled (in .env files)

2. **Testing**: Mix of env vars and UI
   - Critical secrets via UI
   - Dev settings via env vars

3. **Production**: Primarily UI storage
   - Admin-managed configuration
   - Audit trail in Forge
   - Environment-specific overrides when needed

## Type Safety

The schema provides full TypeScript inference:

```typescript
const config = fc.object({
  apiKey: fc.secret().string(),
  baseUrl: fc.string(),
});

// TypeScript knows 'apiKey' and 'baseUrl' are valid
const key = await getConfigValue(config, 'apiKey'); // ✓
const invalid = await getConfigValue(config, 'foo'); // ✗ Type error
```

## Best Practices

1. **Minimize secrets**: Only mark truly sensitive data as secrets
2. **Use env vars for development**: Faster iteration without deployments
3. **Document your schema**: Add comments explaining each field's purpose
4. **String values only**: All config values are strings for consistency
5. **Validate in code**: Add runtime validation for numeric/boolean conversions

## Testing

Run the full test suite:

```bash
npm run types    # TypeScript type checking
npm run lint     # Linting (Biome + Forge)
npm test         # Architecture & API usage tests
```

## Deployment

When you change the schema or configuration code:

```bash
forge deploy --non-interactive -e development
```

The UI will automatically reflect schema changes on next load.
