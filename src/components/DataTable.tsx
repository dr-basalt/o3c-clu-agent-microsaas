import React, { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { APIClient } from '../core/api-client'

export interface Column<T> {
  key: keyof T | string
  header: string
  accessor?: (item: T) => any
  sortable?: boolean
  filterable?: boolean
  render?: (value: any, item: T) => React.ReactNode
}

export interface DataTableProps<T> {
  endpoint: string
  apiClient: APIClient
  columns: Column<T>[]
  pageSize?: number
  searchable?: boolean
  sortable?: boolean
  onRowClick?: (item: T) => void
  renderRow?: (item: T, index: number) => React.ReactNode
  renderEmpty?: () => React.ReactNode
  renderLoading?: () => React.ReactNode
  renderError?: (error: Error) => React.ReactNode
  className?: string
  queryKey?: string[]
}

export interface DataTableState {
  page: number
  limit: number
  search: string
  sortBy?: string
  sortOrder: 'asc' | 'desc'
  filters: Record<string, any>
}

export interface UseDataTableOptions {
  endpoint: string
  apiClient: APIClient
  pageSize?: number
  queryKey?: string[]
}

export interface UseDataTableResult<T> {
  data: T[]
  total: number
  page: number
  limit: number
  hasNext: boolean
  hasPrev: boolean
  isLoading: boolean
  isError: boolean
  error: Error | null
  refetch: () => void
  state: DataTableState
  setState: React.Dispatch<React.SetStateAction<DataTableState>>
  nextPage: () => void
  prevPage: () => void
  setSearch: (search: string) => void
  setSort: (sortBy: string, sortOrder?: 'asc' | 'desc') => void
  setFilter: (key: string, value: any) => void
  clearFilters: () => void
}

// Headless hook for data table logic
export function useDataTable<T = any>({
  endpoint,
  apiClient,
  pageSize = 10,
  queryKey = []
}: UseDataTableOptions): UseDataTableResult<T> {
  const [state, setState] = React.useState<DataTableState>({
    page: 1,
    limit: pageSize,
    search: '',
    sortOrder: 'asc',
    filters: {}
  })

  const query = useQuery({
    queryKey: ['data-table', endpoint, ...queryKey, state],
    queryFn: async () => {
      const params = {
        page: state.page,
        limit: state.limit,
        ...(state.search && { q: state.search }),
        ...(state.sortBy && { sortBy: state.sortBy, sortOrder: state.sortOrder }),
        ...state.filters
      }
      return apiClient.paginate<T>(endpoint, params)
    },
    placeholderData: (previousData) => previousData
  })

  const result = useMemo(() => {
    const data = query.data?.data || { data: [], total: 0, page: 1, limit: pageSize, hasNext: false, hasPrev: false }
    
    return {
      data: data.data,
      total: data.total,
      page: data.page,
      limit: data.limit,
      hasNext: data.hasNext,
      hasPrev: data.hasPrev,
      isLoading: query.isLoading,
      isError: query.isError,
      error: query.error,
      refetch: query.refetch,
      state,
      setState,
      nextPage: () => setState(prev => ({ ...prev, page: prev.page + 1 })),
      prevPage: () => setState(prev => ({ ...prev, page: Math.max(1, prev.page - 1) })),
      setSearch: (search: string) => setState(prev => ({ ...prev, search, page: 1 })),
      setSort: (sortBy: string, sortOrder: 'asc' | 'desc' = 'asc') => 
        setState(prev => ({ ...prev, sortBy, sortOrder, page: 1 })),
      setFilter: (key: string, value: any) => 
        setState(prev => ({ ...prev, filters: { ...prev.filters, [key]: value }, page: 1 })),
      clearFilters: () => setState(prev => ({ ...prev, filters: {}, page: 1 }))
    }
  }, [query, state, pageSize])

  return result
}

// Default UI component (can be overridden)
export function DataTable<T = any>({
  endpoint,
  apiClient,
  columns,
  pageSize = 10,
  searchable = true,
  sortable = true,
  onRowClick,
  renderRow,
  renderEmpty,
  renderLoading,
  renderError,
  className = '',
  queryKey = []
}: DataTableProps<T>) {
  const {
    data,
    total,
    page,
    limit,
    hasNext,
    hasPrev,
    isLoading,
    isError,
    error,
    state,
    nextPage,
    prevPage,
    setSearch,
    setSort
  } = useDataTable<T>({ endpoint, apiClient, pageSize, queryKey })

  if (isLoading && renderLoading) {
    return <>{renderLoading()}</>
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-2">Loading...</span>
      </div>
    )
  }

  if (isError && renderError) {
    return <>{renderError(error!)}</>
  }

  if (isError) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-md p-4">
        <h3 className="text-red-800 font-medium">Error loading data</h3>
        <p className="text-red-600 text-sm mt-1">{error?.message}</p>
      </div>
    )
  }

  if (data.length === 0 && renderEmpty) {
    return <>{renderEmpty()}</>
  }

  if (data.length === 0) {
    return (
      <div className="text-center p-8 text-gray-500">
        <p>No data available</p>
      </div>
    )
  }

  return (
    <div className={`data-table ${className}`}>
      {/* Search */}
      {searchable && (
        <div className="mb-4">
          <input
            type="text"
            placeholder="Search..."
            value={state.search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              {columns.map((column, index) => (
                <th
                  key={index}
                  className={`px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider ${
                    sortable && column.sortable !== false ? 'cursor-pointer hover:bg-gray-100' : ''
                  }`}
                  onClick={() => {
                    if (sortable && column.sortable !== false) {
                      const newOrder = state.sortBy === column.key && state.sortOrder === 'asc' ? 'desc' : 'asc'
                      setSort(column.key as string, newOrder)
                    }
                  }}
                >
                  <div className="flex items-center">
                    {column.header}
                    {sortable && column.sortable !== false && state.sortBy === column.key && (
                      <span className="ml-1">
                        {state.sortOrder === 'asc' ? '↑' : '↓'}
                      </span>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {data.map((item, index) => {
              if (renderRow) {
                return renderRow(item, index)
              }

              return (
                <tr
                  key={index}
                  className={`hover:bg-gray-50 ${onRowClick ? 'cursor-pointer' : ''}`}
                  onClick={() => onRowClick?.(item)}
                >
                  {columns.map((column, colIndex) => {
                    let value
                    if (column.accessor) {
                      value = column.accessor(item)
                    } else {
                      value = (item as any)[column.key]
                    }

                    return (
                      <td key={colIndex} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {column.render ? column.render(value, item) : String(value || '')}
                      </td>
                    )
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between mt-4">
        <div className="text-sm text-gray-700">
          Showing {(page - 1) * limit + 1} to {Math.min(page * limit, total)} of {total} results
        </div>
        <div className="flex space-x-2">
          <button
            onClick={prevPage}
            disabled={!hasPrev}
            className="px-3 py-1 border border-gray-300 rounded-md text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
          >
            Previous
          </button>
          <span className="px-3 py-1 text-sm">
            Page {page}
          </span>
          <button
            onClick={nextPage}
            disabled={!hasNext}
            className="px-3 py-1 border border-gray-300 rounded-md text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  )
}

export default DataTable