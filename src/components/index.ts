// Headless components and hooks for API-First Micro SaaS
export { DataTable, useDataTable } from './DataTable'
export type { DataTableProps, Column, UseDataTableOptions, UseDataTableResult } from './DataTable'

export { APIProvider, useAPI, useAPIClient } from './APIProvider'
export type { APIProviderProps, APIContextValue } from './APIProvider'

export { FormGenerator, useForm } from './FormGenerator'
export type { FormGeneratorProps, FormField, UseFormOptions, UseFormResult } from './FormGenerator'

export { AISearch, useAISearch } from './AISearch'
export type { AISearchProps, UseAISearchOptions, UseAISearchResult } from './AISearch'

export { NLQueryTranslator, useNLQueryTranslator } from './NLQueryTranslator'
export type { NLQueryTranslatorProps, UseNLQueryTranslatorOptions, UseNLQueryTranslatorResult } from './NLQueryTranslator'

// Re-export core API client types for convenience
export type { APIClient, APIClientConfig, APIResponse, PaginatedResponse } from '../core/api-client'
export type { SemanticSearchOptions, SemanticSearchResult, NLQueryOptions, NLQueryResult } from '../core/ai-search'