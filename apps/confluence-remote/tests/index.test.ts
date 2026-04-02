import { err, ok } from "neverthrow";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SearchConfluenceRemotePayload } from "../src/actionpayload";

// ---------------------------------------------------------------------------
// Mock forge-ahead/config so that @forge/kvs (which requires the Forge
// runtime global.__forge_fetch__) is never imported in the test environment.
//
// We replace createForgeKvsStore() with a factory returning an in-memory
// store whose get() returns undefined — the resolver then falls back to the
// FORGE_* environment variables set in beforeEach().
// All other exports (fc, getConfigValue, etc.) pass through from the real module.
// ---------------------------------------------------------------------------
const mockKvs = vi.hoisted(() => ({
  get: vi.fn().mockResolvedValue(undefined),
  set: vi.fn().mockResolvedValue(undefined),
  delete: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("forge-ahead/config", async () => {
  // Import the real module to preserve fc, getConfigValue, etc.
  const real = await vi.importActual("forge-ahead/config");
  return {
    ...real,
    createForgeKvsStore: () => mockKvs,
    listStoredConfigKeys: vi.fn().mockResolvedValue([]),
  };
});

/**
 * Mock forge-ahead/errors module to avoid runtime dependencies
 */
vi.mock("forge-ahead/errors", () => ({
  ok: (value: unknown) => ok(value),
  StandardError: {
    add: vi.fn(),
    getOrDefault: vi.fn((status: number) => ({
      error: vi.fn((errorData: unknown, _: unknown, _url: unknown) => {
        return err({
          type: "about:blank",
          title: "Internal Server Error",
          status: status,
          detail: String(errorData),
        });
      }),
    })),
  },
}));

/**
 * Mock global fetch function to avoid actual HTTP requests
 */
global.fetch = vi.fn();

// Import after mocking
const { confluenceCqlSearch } = await import("../src/index");
const { StandardError } = await import("forge-ahead/errors");

describe("confluenceCqlSearch", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // KVS always returns undefined in tests → resolver falls back to env vars
    mockKvs.get.mockResolvedValue(undefined);
    // Set env vars using the new FORGE_ convention (forge-ahead/config convention)
    process.env.FORGE_CONFLUENCE_REMOTE_URL =
      "https://mycompany.atlassian.net/wiki";
    process.env.FORGE_API_TOKEN = "test-bearer-token-123";
    // Remove old env vars so they don't interfere
    delete process.env.CONFLUENCE_CLOUD_ID;
    delete process.env.CONFLUENCE_SERVICE_ACCOUNT;
    delete process.env.CONFLUENCE_API_TOKEN;
  });

  /**
   * Mock successful /_edge/tenant_info response returning a cloud ID.
   */
  const createMockTenantInfoResponse = (cloudId = "test-cloud-id") => ({
    ok: true,
    status: 200,
    json: vi.fn().mockResolvedValue({ cloudId }),
    text: vi.fn(),
  });

  /**
   * Wire up fetch to return the tenant_info response first, then the search
   * response. This matches the two sequential fetch calls made by the code:
   *   1. GET https://mycompany.atlassian.net/_edge/tenant_info
   *   2. GET https://api.atlassian.com/ex/confluence/<cloudId>/wiki/rest/api/search
   */
  const mockFetchSequence = (
    tenantResponse: ReturnType<typeof createMockTenantInfoResponse>,
    searchResponse: unknown,
  ) => {
    vi.mocked(global.fetch)
      .mockResolvedValueOnce(tenantResponse as never)
      .mockResolvedValueOnce(searchResponse as never);
  };

  /**
   * Mock successful Confluence CQL Search API response
   */
  const createMockSuccessResponse = (searchData: {
    results: Array<{
      id: string;
      type: string;
      status: string;
      title: string;
      space?: { key: string; name: string };
      history?: { createdDate: string; lastUpdated?: { when: string } };
      url: string;
      content?: string;
      excerpt?: string;
    }>;
    start: number;
    limit: number;
    size: number;
    totalSize?: number;
  }) => {
    return {
      ok: true,
      json: vi.fn().mockResolvedValue(searchData),
      text: vi.fn(),
      status: 200,
    };
  };

  /**
   * Mock failed Confluence API response
   */
  const createMockErrorResponse = (
    status: number,
    errorText: string,
    statusText = "Error",
  ) => {
    return {
      ok: false,
      status,
      statusText,
      text: vi.fn().mockResolvedValue(errorText),
      json: vi.fn(),
    };
  };

  it("should successfully search Confluence with CQL query and return results", async () => {
    const searchData = {
      results: [
        {
          id: "page-123",
          type: "page",
          status: "current",
          title: "Test Page",
          space: {
            key: "TEST",
            name: "Test Space",
          },
          history: {
            createdDate: "2024-01-10T08:30:00Z",
            lastUpdated: {
              when: "2024-01-15T10:00:00Z",
            },
          },
          url: "https://example.atlassian.net/wiki/spaces/TEST/pages/123",
          excerpt: "This is test content",
        },
      ],
      start: 0,
      limit: 25,
      size: 1,
      totalSize: 1,
    };

    const mockResponse = createMockSuccessResponse(searchData);
    mockFetchSequence(createMockTenantInfoResponse(), mockResponse);

    const payload: SearchConfluenceRemotePayload = {
      searchText: "test",
      context: { cloudId: "test-cloud" } as never,
    };

    const result = await confluenceCqlSearch(payload);

    // Result should be successful
    expect(result.isOk()).toBe(true);
    if (result.isOk()) {
      expect(result.value).toEqual(searchData);
      expect(result.value.size).toBe(1);
      expect(result.value.results).toHaveLength(1);
      expect(result.value.results[0].title).toBe("Test Page");
    }
    // Verify tenant_info was called first
    expect(vi.mocked(global.fetch).mock.calls[0]?.[0]).toContain(
      "_edge/tenant_info",
    );
    // Verify the search used the resolved cloud ID
    expect(vi.mocked(global.fetch).mock.calls[1]?.[0]).toContain(
      "https://api.atlassian.com/ex/confluence/test-cloud-id/wiki/rest/api/search",
    );
  });

  it("should handle search results with no matches", async () => {
    const searchData = {
      results: [],
      start: 0,
      limit: 25,
      size: 0,
      totalSize: 0,
    };

    const mockResponse = createMockSuccessResponse(searchData);
    mockFetchSequence(createMockTenantInfoResponse(), mockResponse);

    const payload: SearchConfluenceRemotePayload = {
      searchText: "nonexistent",
      context: { cloudId: "test-cloud" } as never,
    };

    const result = await confluenceCqlSearch(payload);

    expect(result.isOk()).toBe(true);
    if (result.isOk()) {
      expect(result.value).toEqual(searchData);
      expect(result.value.results).toHaveLength(0);
      expect(result.value.size).toBe(0);
    }
  });

  it("should handle API error responses gracefully", async () => {
    const errorMessage = "Invalid CQL query";
    const mockResponse = createMockErrorResponse(
      400,
      errorMessage,
      "Bad Request",
    );
    mockFetchSequence(createMockTenantInfoResponse(), mockResponse);

    const payload: SearchConfluenceRemotePayload = {
      searchText: "invalid cql syntax",
      context: { cloudId: "test-cloud" } as never,
    };

    const result = await confluenceCqlSearch(payload);

    expect(result.isErr()).toBe(true);
    if (result.isErr()) {
      expect(result.error.status).toBe(400);
      expect(result.error.detail).toBeDefined();
    }
    expect(StandardError.add).toHaveBeenCalledWith(400, "Bad Request");
  });

  it("should handle network errors", async () => {
    // Network error on the tenant_info call
    vi.mocked(global.fetch).mockRejectedValue(new Error("Network timeout"));

    const payload: SearchConfluenceRemotePayload = {
      searchText: "test",
      context: { cloudId: "test-cloud" } as never,
    };

    const result = await confluenceCqlSearch(payload);

    expect(result.isErr()).toBe(true);
    if (result.isErr()) {
      expect(result.error.status).toBe(500);
      expect(result.error.detail).toContain("Network timeout");
    }
  });

  it("should handle non-Error objects thrown as errors", async () => {
    // Non-Error thrown on the tenant_info call
    vi.mocked(global.fetch).mockRejectedValue("Unknown error string");

    const payload: SearchConfluenceRemotePayload = {
      searchText: "test",
      context: { cloudId: "test-cloud" } as never,
    };

    const result = await confluenceCqlSearch(payload);

    expect(result.isErr()).toBe(true);
    if (result.isErr()) {
      expect(result.error.status).toBe(500);
      expect(result.error.detail).toContain("Unknown error string");
    }
  });

  it("should make fetch request with correct URL and headers", async () => {
    const mockResponse = createMockSuccessResponse({
      results: [
        {
          id: "page-auth",
          type: "page",
          status: "current",
          title: "Auth Test",
          url: "https://example.atlassian.net/wiki/pages/auth",
        },
      ],
      start: 0,
      limit: 25,
      size: 1,
      totalSize: 1,
    });

    mockFetchSequence(createMockTenantInfoResponse(), mockResponse);

    const payload: SearchConfluenceRemotePayload = {
      searchText: "auth",
      context: { cloudId: "test-cloud", customField: "customValue" } as never,
    };

    await confluenceCqlSearch(payload);

    // Verify tenant_info was resolved first
    expect(vi.mocked(global.fetch).mock.calls[0]?.[0]).toContain(
      "_edge/tenant_info",
    );

    // Verify the search call used the correct URL and headers
    expect(vi.mocked(global.fetch).mock.calls[1]?.[0]).toContain(
      "https://api.atlassian.com/ex/confluence/test-cloud-id/wiki/rest/api/search",
    );
    expect(vi.mocked(global.fetch).mock.calls[1]?.[1]).toMatchObject({
      method: "GET",
      headers: expect.objectContaining({
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Bearer test-bearer-token-123",
      }),
    });
  });

  it("should return error when remote Confluence URL is not configured", async () => {
    const consoleErrorSpy = vi.spyOn(console, "error");
    // Remove the URL env var — no KVS value either (mockKvs.get returns undefined)
    delete process.env.FORGE_CONFLUENCE_REMOTE_URL;

    const payload: SearchConfluenceRemotePayload = {
      searchText: "test",
      context: { cloudId: "test-cloud" } as never,
    };

    const result = await confluenceCqlSearch(payload);

    expect(result.isErr()).toBe(true);
    if (result.isErr()) {
      expect(result.error.status).toBe(500);
      expect(result.error.detail).toContain(
        "Remote Confluence URL is not configured",
      );
    }

    expect(consoleErrorSpy).toHaveBeenCalledWith(
      expect.stringContaining("Error building Confluence API URL:"),
    );

    consoleErrorSpy.mockRestore();
  });

  it("should return error when API token is not configured", async () => {
    const consoleErrorSpy = vi.spyOn(console, "error");
    // Remove the token env var — no KVS value either (mockKvs.get returns undefined)
    delete process.env.FORGE_API_TOKEN;
    // URL is configured so tenant_info resolves successfully
    vi.mocked(global.fetch).mockResolvedValueOnce(
      createMockTenantInfoResponse() as never,
    );

    const payload: SearchConfluenceRemotePayload = {
      searchText: "test",
      context: { cloudId: "test-cloud" } as never,
    };

    const result = await confluenceCqlSearch(payload);

    expect(result.isErr()).toBe(true);
    if (result.isErr()) {
      expect(result.error.status).toBe(500);
      expect(result.error.detail).toContain("API token is not configured");
    }

    expect(consoleErrorSpy).toHaveBeenCalledWith(
      expect.stringContaining("Error building authentication header:"),
    );

    consoleErrorSpy.mockRestore();
  });
});
