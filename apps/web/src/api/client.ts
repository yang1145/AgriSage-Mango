import axios, { type AxiosError, type AxiosRequestConfig } from 'axios'
import { API_PREFIX } from '@agri-sage/shared'
import type { ApiErrorBody } from '@agri-sage/shared'

const TOKEN_KEY = 'agri_sage_mango_token'

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

export const http = axios.create({
  baseURL: API_PREFIX,
  timeout: 20_000,
  headers: {
    'Content-Type': 'application/json',
  },
})

http.interceptors.request.use((config) => {
  const token = tokenStore.get()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

http.interceptors.response.use(
  (res) => res,
  (error: AxiosError<ApiErrorBody>) => {
    const message =
      error.response?.data?.message || error.message || '网络请求失败'
    return Promise.reject(new Error(message))
  },
)

export async function apiGet<T>(url: string, config?: AxiosRequestConfig) {
  const { data } = await http.get<T>(url, config)
  return data
}

export async function apiPost<T>(
  url: string,
  body?: unknown,
  config?: AxiosRequestConfig,
) {
  const { data } = await http.post<T>(url, body, config)
  return data
}

export async function apiPut<T>(
  url: string,
  body?: unknown,
  config?: AxiosRequestConfig,
) {
  const { data } = await http.put<T>(url, body, config)
  return data
}

export async function apiDelete<T>(url: string, config?: AxiosRequestConfig) {
  const res = await http.delete<T>(url, {
    ...config,
    validateStatus: (s) => (s >= 200 && s < 300) || s === 204,
  })
  return res.data
}
