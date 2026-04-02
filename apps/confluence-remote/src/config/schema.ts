/**
 * Configuration schema for the remote Confluence Rovo agent.
 *
 * Two fields are required:
 *  - confluenceRemoteUrl – the Confluence site URL for the remote Confluence instance
 *                          e.g. https://mycompany.atlassian.net/wiki
 *                          The cloud ID is resolved automatically via /_edge/tenant_info
 *  - apiToken            – a Bearer token for authenticating to the remote Confluence instance
 *
 * Values can be set via the Confluence global settings UI (saved to Forge KVS)
 * or via environment variables as a fallback during development:
 *   FORGE_CONFLUENCE_REMOTE_URL=https://mycompany.atlassian.net/wiki
 *   FORGE_API_TOKEN=admin@example.com:your-api-token
 */

import { fc } from "forge-ahead/config";

export const confluenceRemoteConfig = fc.object({
  confluenceRemoteUrl: fc.string(),
  apiToken: fc.secret().string(),
});
