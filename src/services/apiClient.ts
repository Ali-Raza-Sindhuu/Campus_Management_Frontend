/** @deprecated Use the shared client from `@/shared/api/httpClient`. */
export {
  API_BASE_URL,
  apiDataClient,
  buildRequestUrl,
  setAuthTokenProvider,
  setUnauthorizedHandler,
} from '@/shared/api/httpClient';
export type {
  ApiRequestConfig,
  ApiResponse,
  ApiResponseType,
  AuthTokenProvider,
  UnauthorizedHandler,
} from '@/shared/api/httpClient';
/** @deprecated Import ApiError from `@/shared/api/errors`. */
export { ApiError } from '@/shared/api/errors';
