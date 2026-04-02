import { createForgeKvsStore, getConfigValue } from "forge-ahead/config";
import {
  ok,
  type ProblemDetails,
  type Result,
  StandardError,
} from "forge-ahead/errors";
import { err } from "neverthrow";
import type { SearchConfluenceRemotePayload } from "./actionpayload";
import type { SearchPageResponse } from "./apis";
import { confluenceRemoteConfig } from "./config/schema";

// Shared KVS store for reading configuration at invocation time.
// Resolution priority: KVS (UI-saved) → env var → undefined
const store = createForgeKvsStore();

/**
 * The shape of the /_edge/tenant_info response.
 * We only need cloudId; other fields are ignored.
 */
interface TenantInfo {
  cloudId: string;
  [key: string]: unknown;
}

/**
 * Resolve the Atlassian cloud ID for a given Confluence site URL by calling
 * the public /_edge/tenant_info endpoint.
 *
 * @param siteUrl - The base URL of the Confluence site, e.g.
 *                  "https://mycompany.atlassian.net/wiki" or
 *                  "https://mycompany.atlassian.net"
 * @returns A Result containing the cloudId string, or an error.
 */
async function resolveCloudId(
  siteUrl: string,
): Promise<Result<string, ProblemDetails>> {
  // Use the WHATWG URL API (built into Node 10+ and all modern browsers) to
  // correctly normalise the site URL rather than manual string manipulation.
  //
  // Strategy: parse the URL, take only the origin (scheme + host + port),
  // then append the known /_edge/tenant_info path. This correctly handles:
  //   - Trailing slashes:  https://mycompany.atlassian.net/
  //   - /wiki suffix:      https://mycompany.atlassian.net/wiki
  //   - Deep paths:        https://mycompany.atlassian.net/wiki/spaces/FOO
  //   - Ports:             https://mycompany.atlassian.net:8443/wiki
  let tenantInfoUrl: string;
  try {
    const parsed = new URL(siteUrl);
    // origin is scheme + host + port, with no path — exactly what we need
    tenantInfoUrl = `${parsed.origin}/_edge/tenant_info`;
  } catch {
    return StandardError.getOrDefault(400).error(
      `Invalid remote Confluence URL: "${siteUrl}". Please enter a valid URL such as https://mycompany.atlassian.net/wiki`,
    );
  }

  try {
    const response = await fetch(tenantInfoUrl, {
      method: "GET",
      headers: { Accept: "application/json" },
    });

    if (!response.ok) {
      const errorText = await response.text();
      return StandardError.getOrDefault(response.status).error(
        `Failed to resolve cloud ID from ${tenantInfoUrl}: ${errorText}`,
        undefined,
        tenantInfoUrl,
      );
    }

    const tenantInfo = (await response.json()) as TenantInfo;

    if (!tenantInfo.cloudId) {
      return StandardError.getOrDefault(500).error(
        `No cloudId returned by ${tenantInfoUrl}`,
      );
    }

    return ok(tenantInfo.cloudId);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return StandardError.getOrDefault(500).error(
      `Error fetching tenant info from ${tenantInfoUrl}: ${message}`,
    );
  }
}

/**
 * Constructs the Confluence CQL Search API URL with proper encoding.
 *
 * Reads confluenceRemoteUrl (the Confluence site URL) from KVS / env var,
 * then resolves the cloud ID via /_edge/tenant_info, and builds the
 * api.atlassian.com search endpoint URL.
 *
 * @param cqlQuery - The CQL query string to search for
 * @returns A Result containing the fully constructed API URL, or an error if not configured
 */
async function buildConfluenceCqlSearchUrl(
  cqlQuery: string,
): Promise<Result<string, ProblemDetails>> {
  const siteUrl = await getConfigValue(
    confluenceRemoteConfig,
    "confluenceRemoteUrl",
    store,
  );

  if (!siteUrl) {
    return StandardError.getOrDefault(500).error(
      "Remote Confluence URL is not configured. Set it via the Confluence global settings page or the FORGE_CONFLUENCE_REMOTE_URL environment variable.",
    );
  }

  // Resolve the cloud ID from the site URL
  const cloudIdResult = await resolveCloudId(siteUrl);
  if (cloudIdResult.isErr()) {
    return cloudIdResult;
  }
  const cloudId = cloudIdResult.value;

  // URL encode the CQL query to ensure special characters are properly handled
  const encodedCql = encodeURIComponent(cqlQuery);

  // Construct the full API endpoint URL using the resolved cloud ID
  const limit = 25; // Default = 25, adjust to fit Rovo context window
  const apiUrl = `https://api.atlassian.com/ex/confluence/${cloudId}/wiki/rest/api/search?limit=${limit}&cql=${encodedCql}`;
  return ok(apiUrl);
}

/**
 * Constructs a Bearer Authorization header from the stored API token.
 *
 * Reads apiToken from KVS (set via the config UI) with fallback to the
 * FORGE_API_TOKEN environment variable for local development.
 *
 * @returns A Result containing the Authorization header value, or an error if not configured
 */
async function getBearerAuthHeader(): Promise<Result<string, ProblemDetails>> {
  const apiToken = await getConfigValue(
    confluenceRemoteConfig,
    "apiToken",
    store,
  );

  if (!apiToken) {
    return StandardError.getOrDefault(500).error(
      "API token is not configured. Set it via the Confluence global settings page or the FORGE_API_TOKEN environment variable.",
    );
  }

  return ok(`Bearer ${apiToken}`);
}

/**
 * Result type for confluenceCqlSearch using neverthrow.
 * Returns a Promise that resolves to a Result containing either:
 * - Ok: SearchPageResponse (auto-generated from OpenAPI schema) on success
 * - Err: ProblemDetails on failure
 */
type ConfluenceCqlSearchResult = Promise<
  Result<SearchPageResponse, ProblemDetails>
>;

/**
 * Searches Confluence content using CQL (Confluence Query Language) via the REST API v1.
 * This function executes a CQL query and returns matching pages with metadata.
 *
 * Uses neverthrow Result type for functional error handling instead of exceptions.
 *
 * @param payload - The action payload containing the CQL query string
 * @returns A Result promise that resolves to either a success or error response
 */
export async function confluenceCqlSearch(
  payload: SearchConfluenceRemotePayload,
): ConfluenceCqlSearchResult {
  // Extract the search text from the payload and use it as a CQL query
  const cqlQuery = `text ~ "${payload.searchText}"`;

  // Construct the search URL (async — reads from KVS)
  const urlResult = await buildConfluenceCqlSearchUrl(cqlQuery);

  // If URL construction failed, bubble up the error
  if (urlResult.isErr()) {
    console.error(
      `Error building Confluence API URL: ${urlResult.error.detail}`,
    );
    return err(urlResult.error);
  }

  // Extract the URL from the successful Result
  const apiUrl = urlResult.value;

  // Get the Bearer Auth header (async — reads from KVS)
  const authResult = await getBearerAuthHeader();

  // If auth header construction failed, bubble up the error
  if (authResult.isErr()) {
    console.error(
      `Error building authentication header: ${authResult.error.detail}`,
    );
    return err(authResult.error);
  }

  // Extract the auth header from the successful Result
  const authHeader = authResult.value;

  try {
    // Build the request headers
    const headers: Record<string, string> = {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: authHeader,
    };

    // Make the API request to Confluence using standard fetch
    // This makes a direct HTTP request to the Confluence REST API with Basic Auth
    // Note: the standard api.atlassian.com URL must be configured in the manifest:
    // permissions.external.fetch.backend.address
    const response = await fetch(apiUrl, {
      method: "GET",
      headers,
    });

    // Check if the response is successful
    if (!response.ok) {
      const errorText = await response.text();
      const errorMessage = `Confluence CQL Search API error (${response.status}): ${errorText}`;

      console.error(`Error executing CQL search: ${errorMessage}`);
      StandardError.add(response.status, response.statusText);

      // Return an error Result
      return StandardError.getOrDefault(response.status).error(
        errorText,
        undefined,
        apiUrl,
      );
    }

    // Parse the JSON response
    const searchData = (await response.json()) as SearchPageResponse;

    // Log success for debugging
    console.log(
      `CQL search ${cqlQuery} returned ${searchData.size} results (total: ${searchData.totalSize ?? searchData.size})`,
    );

    // Return a successful Result with the search results
    return ok(searchData);
  } catch (error) {
    // Handle unexpected errors (e.g., network failures, parsing errors)
    // Extract error message from Error objects or convert other types to string
    const errorMessage = error instanceof Error ? error.message : String(error);

    console.error(`Unexpected error during CQL search: ${errorMessage}`);

    // Return an error Result using StandardError helper
    // This allows the Rovo agent to gracefully handle errors
    return StandardError.getOrDefault(500).error(errorMessage);
  }
}
