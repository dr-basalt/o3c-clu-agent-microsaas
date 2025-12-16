import React, { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { AISearchEngine, SemanticSearchResult } from '../core/ai-search'
import { useAPIClient } from './APIProvider'

export interface AISearchProps<T = any> {
  endpoint: string
  placeholder?: string
  fields?: string[]
  limit?: number
  threshold?: number
  onResultClick?: (result: SemanticSearchResult<T>) => void
  renderResult?: (result: SemanticSearchResult<T>, index: number) => React.ReactNode
  renderEmpty?: () => React.ReactNode
  renderLoading?: () => React.ReactNode
  renderError?: (error: Error) => React.ReactNode
  className?: string
  debounceMs?: number
}

export interface UseAISearchOptions {
  endpoint: string
  fields?: string[]
  limit?: number
  threshold?: number
  debounceMs?: number
}

export interface UseAISearchResult<T = any> {
  query: string
  setQuery: (query: string) => void
  results: SemanticSearchResult<T>[]
  total: number
  isLoading: boolean
  isError: boolean
  error: Error | null
  processingTime: number
  search: (searchQuery: string) => void
  clear: () => void
}

// Debounce hook
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value)

  React.useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value)
    }, delay)

    return () => {
      clearTimeout(handler)
    }
  }, [value, delay])

  return debouncedValue
}

// Headless AI search hook
export function useAISearch<T = any>({
  endpoint,
  fields,
  limit = 10,
  threshold = 0.1,
  debounceMs = 300
}: UseAISearchOptions): UseAISearchResult<T> {
  const apiClient = useAPIClient()
  const [query, setQuery] = useState('')
  const debouncedQuery = useDebounce(query, debounceMs)

  const aiSearchEngine = useMemo(() => new AISearchEngine(apiClient), [apiClient])

  const searchQuery = useQuery({
    queryKey: ['ai-search', endpoint, debouncedQuery, fields, limit, threshold],
    queryFn: async () => {
      if (!debouncedQuery.trim()) {
        return {
          results: [],
          total: 0,
          query: '',
          processingTime: 0
        }
      }

      return aiSearchEngine.semanticSearch<T>({
        query: debouncedQuery,
        endpoint,
        fields,
        limit,
        threshold
      })
    },
    enabled: true,
    placeholderData: (previousData) => previousData
  })

  const search = (searchQuery: string) => {
    setQuery(searchQuery)
  }

  const clear = () => {
    setQuery('')
  }

  return {
    query,
    setQuery,
    results: (searchQuery.data as any)?.results || [],
    total: (searchQuery.data as any)?.total || 0,
    isLoading: searchQuery.isLoading,
    isError: searchQuery.isError,
    error: searchQuery.error as Error | null,
    processingTime: (searchQuery.data as any)?.processingTime || 0,
    search,
    clear
  }
}

// Default result renderer
function DefaultResultRenderer<T>({ result, index }: { result: SemanticSearchResult<T>; index: number }) {
  return (
    <div className="p-4 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer">
      <div className="flex justify-between items-start mb-2">
        <div className="font-medium text-gray-900">Result {index + 1}</div>
        <div className="text-sm text-gray-500">
          Score: {(result.score * 100).toFixed(1)}%
        </div>
      </div>
      
      {result.highlights.length > 0 && (
        <div className="mb-2">
          <div className="text-sm text-gray-600 mb-1">Highlights:</div>
          <div className="flex flex-wrap gap-1">
            {result.highlights.map((highlight, i) => (
              <span key={i} className="px-2 py-1 bg-yellow-100 text-yellow-800 text-xs rounded">
                {highlight}
              </span>
            ))}
          </div>
        </div>
      )}
      
      <pre className="text-sm text-gray-700 bg-gray-100 p-2 rounded overflow-x-auto">
        {JSON.stringify(result.item, null, 2)}
      </pre>
    </div>
  )
}

// AI Search component
export function AISearch<T = any>({
  endpoint,
  placeholder = "Search with AI...",
  fields,
  limit = 10,
  threshold = 0.1,
  onResultClick,
  renderResult,
  renderEmpty,
  renderLoading,
  renderError,
  className = '',
  debounceMs = 300
}: AISearchProps<T>) {
  const {
    query,
    setQuery,
    results,
    total,
    isLoading,
    isError,
    error,
    processingTime,
    clear
  } = useAISearch<T>({ endpoint, fields, limit, threshold, debounceMs })

  if (isError && renderError) {
    return <>{renderError(error!)}</>
  }

  if (isError) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-md p-4">
        <h3 className="text-red-800 font-medium">AI Search Error</h3>
        <p className="text-red-600 text-sm mt-1">{error?.message}</p>
      </div>
    )
  }

  return (
    <div className={`ai-search ${className}`}>
      {/* Search Input */}
      <div className="relative mb-4">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          className="w-full px-4 py-2 pr-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        
        {query && (
          <button
            onClick={clear}
            className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
          >
            ✕
          </button>
        )}
        
        {isLoading && (
          <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
          </div>
        )}
      </div>

      {/* Search Stats */}
      {query && !isLoading && (
        <div className="text-sm text-gray-600 mb-4">
          Found {total} results in {processingTime}ms
        </div>
      )}

      {/* Loading State */}
      {isLoading && renderLoading && (
        <>{renderLoading()}</>
      )}

      {isLoading && !renderLoading && (
        <div className="flex items-center justify-center p-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-2">Searching...</span>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && query && results.length === 0 && renderEmpty && (
        <>{renderEmpty()}</>
      )}

      {!isLoading && query && results.length === 0 && !renderEmpty && (
        <div className="text-center p-8 text-gray-500">
          <p>No results found for "{query}"</p>
          <p className="text-sm mt-1">Try adjusting your search terms</p>
        </div>
      )}

      {/* Results */}
      {!isLoading && results.length > 0 && (
        <div className="space-y-3">
          {results.map((result, index) => (
            <div
              key={index}
              onClick={() => onResultClick?.(result)}
              className={onResultClick ? 'cursor-pointer' : ''}
            >
              {renderResult ? (
                renderResult(result, index)
              ) : (
                <DefaultResultRenderer result={result} index={index} />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default AISearch