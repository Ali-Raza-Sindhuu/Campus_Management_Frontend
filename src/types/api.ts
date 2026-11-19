/** Envelope returned by the university API: `{ success, message, data }`. */
export interface ApiResponse<T> {
  data: T;
}

/** Paged list envelope used by admin list endpoints. */
export interface PagedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface NamedRecord {
  id: number;
  name: string;
}
