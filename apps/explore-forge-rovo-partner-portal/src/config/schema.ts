/**
 * Configuration schema for the Partner Portal Rovo agent.
 *
 * Two fields are required:
 *  - partnerPortalUrl  – the Confluence site URL for the Partner Portal
 *                        e.g. https://mycompany.atlassian.net/wiki
 *                        The cloud ID is resolved automatically via /_edge/tenant_info
 *  - apiToken          – a Bearer token for authenticating to the Partner Portal
 *
 * Values can be set via the Confluence global settings UI (saved to Forge KVS)
 * or via environment variables as a fallback during development:
 *   FORGE_PARTNER_PORTAL_URL=https://mycompany.atlassian.net/wiki
 *   FORGE_API_TOKEN=admin@example.com:your-api-token
 */

import { fc } from "forge-ahead/config";

export const partnerPortalConfig = fc.object({
  partnerPortalUrl: fc.string(),
  apiToken: fc.secret().string(),
});
