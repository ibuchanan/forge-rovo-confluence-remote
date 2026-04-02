import type { components, paths } from "./confluence-1/types";

export type SearchResult = components["schemas"]["SearchResult"];

export type SearchByCQLParams =
  paths["/wiki/rest/api/search"]["get"]["parameters"];

export type SearchPageResponse =
  components["schemas"]["SearchPageResponseSearchResult"];
export type SearchByCQLResponse =
  paths["/wiki/rest/api/search"]["get"]["responses"][200]["content"]["application/json"];
