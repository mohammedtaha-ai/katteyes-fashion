/**
 * Request function used by the generated API code (see `kubb.config.ts`).
 * It goes through `apiClient`, so the auth token, the 401 handling and the
 * base URL (which already ends in `/api/v1`) apply to generated calls too.
 */
import type { AxiosError, AxiosRequestConfig, AxiosResponse } from 'axios'
import { apiClient } from './client'

export type RequestConfig<TData = unknown> = Omit<AxiosRequestConfig, 'data'> & {
  data?: TData | FormData
}

export type ResponseConfig<TData = unknown> = AxiosResponse<TData>

export type ResponseErrorConfig<TError = unknown> = AxiosError<TError>

const client = <TResponseData, _TError = unknown, TRequestData = unknown>(
  config: RequestConfig<TRequestData>,
): Promise<ResponseConfig<TResponseData>> =>
  apiClient.request<TResponseData>(
    // `apiClient` defaults to JSON, which would make axios serialise FormData
    // as a JSON string and lose the files.
    config.data instanceof FormData
      ? { ...config, headers: { ...config.headers, 'Content-Type': 'multipart/form-data' } }
      : config,
  )

export type Client = typeof client

export default client
