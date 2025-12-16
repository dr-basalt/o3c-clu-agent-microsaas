import React, { createContext, useContext, useMemo } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { APIClient, APIClientConfig } from '../core/api-client'

export interface APIProviderProps {
  config: APIClientConfig
  children: React.ReactNode
  queryClient?: QueryClient
}

export interface APIContextValue {
  apiClient: APIClient
  config: APIClientConfig
}

const APIContext = createContext<APIContextValue | null>(null)

export function APIProvider({ config, children, queryClient }: APIProviderProps) {
  const defaultQueryClient = useMemo(() => new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 5 * 60 * 1000, // 5 minutes
        gcTime: 10 * 60 * 1000, // 10 minutes (was cacheTime)
        retry: 3,
        retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
      },
    },
  }), [])

  const apiClient = useMemo(() => new APIClient(config), [config])

  const contextValue = useMemo(() => ({
    apiClient,
    config
  }), [apiClient, config])

  return (
    <QueryClientProvider client={queryClient || defaultQueryClient}>
      <APIContext.Provider value={contextValue}>
        {children}
      </APIContext.Provider>
    </QueryClientProvider>
  )
}

export function useAPI(): APIContextValue {
  const context = useContext(APIContext)
  if (!context) {
    throw new Error('useAPI must be used within an APIProvider')
  }
  return context
}

export function useAPIClient(): APIClient {
  const { apiClient } = useAPI()
  return apiClient
}

export default APIProvider