export interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
  errors?: unknown;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface LookupOption<TId extends number | string = number> {
  id: TId;
  label: string;
}

export interface Versioned {
  version: number;
}

export interface AuditFields {
  createdAt?: string;
  createdBy?: number | string | null;
  updatedAt?: string;
  updatedBy?: number | string | null;
}
