import axios, { AxiosInstance, AxiosResponse } from 'axios'

export interface APIClientConfig {
  baseURL: string
  token?: string
  timeout?: number
}

export interface APIResponse<T = any> {
  data: T
  status: number
  headers: Record<string, string>
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  limit: number
  hasNext: boolean
  hasPrev: boolean
}

export class APIClient {
  private client: AxiosInstance

  constructor(config: APIClientConfig) {
    this.client = axios.create({
      baseURL: config.baseURL,
      timeout: config.timeout || 10000,
      headers: {
        'Content-Type': 'application/json',
        ...(config.token && { Authorization: `Bearer ${config.token}` })
      }
    })

    // Add response interceptor for consistent error handling
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        console.error('API Error:', error.response?.data || error.message)
        return Promise.reject(error)
      }
    )
  }

  setAuthToken(token: string) {
    this.client.defaults.headers.Authorization = `Bearer ${token}`
  }

  removeAuthToken() {
    delete this.client.defaults.headers.Authorization
  }

  async get<T = any>(url: string, params?: Record<string, any>): Promise<APIResponse<T>> {
    const response: AxiosResponse<T> = await this.client.get(url, { params })
    return {
      data: response.data,
      status: response.status,
      headers: response.headers as Record<string, string>
    }
  }

  async post<T = any>(url: string, data?: any): Promise<APIResponse<T>> {
    const response: AxiosResponse<T> = await this.client.post(url, data)
    return {
      data: response.data,
      status: response.status,
      headers: response.headers as Record<string, string>
    }
  }

  async put<T = any>(url: string, data?: any): Promise<APIResponse<T>> {
    const response: AxiosResponse<T> = await this.client.put(url, data)
    return {
      data: response.data,
      status: response.status,
      headers: response.headers as Record<string, string>
    }
  }

  async patch<T = any>(url: string, data?: any): Promise<APIResponse<T>> {
    const response: AxiosResponse<T> = await this.client.patch(url, data)
    return {
      data: response.data,
      status: response.status,
      headers: response.headers as Record<string, string>
    }
  }

  async delete<T = any>(url: string): Promise<APIResponse<T>> {
    const response: AxiosResponse<T> = await this.client.delete(url)
    return {
      data: response.data,
      status: response.status,
      headers: response.headers as Record<string, string>
    }
  }

  // Utility methods for common patterns
  async paginate<T = any>(
    url: string,
    params: { page?: number; limit?: number; [key: string]: any } = {}
  ): Promise<APIResponse<PaginatedResponse<T>>> {
    const { page = 1, limit = 10, ...otherParams } = params
    return this.get<PaginatedResponse<T>>(url, { page, limit, ...otherParams })
  }

  async search<T = any>(
    url: string,
    query: string,
    params: Record<string, any> = {}
  ): Promise<APIResponse<T[]>> {
    return this.get<T[]>(url, { q: query, ...params })
  }

  // Health check
  async healthCheck(): Promise<APIResponse<{ status: string; timestamp: string }>> {
    return this.get('/health')
  }
}

// Factory function for creating API clients
export const createAPIClient = (config: APIClientConfig): APIClient => {
  return new APIClient(config)
}

// Default export for convenience
export default APIClient