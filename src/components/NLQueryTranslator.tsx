import React, { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { AISearchEngine, NLQueryResult } from '../core/ai-search'
import { useAPIClient } from './APIProvider'

export interface NLQueryTranslatorProps {
  onQueryGenerated?: (result: NLQueryResult) => void
  onExecuteQuery?: (result: NLQueryResult) => void
  placeholder?: string
  examples?: Array<{ nl: string; api: string }>
  schema?: any
  className?: string
  showExamples?: boolean
  autoExecute?: boolean
}

export interface UseNLQueryTranslatorOptions {
  onQueryGenerated?: (result: NLQueryResult) => void
  onExecuteQuery?: (result: NLQueryResult) => void
  examples?: Array<{ nl: string; api: string }>
  schema?: any
  autoExecute?: boolean
}

export interface UseNLQueryTranslatorResult {
  naturalLanguage: string
  setNaturalLanguage: (query: string) => void
  result: NLQueryResult | null
  isTranslating: boolean
  isExecuting: boolean
  error: Error | null
  translate: (query: string) => void
  executeQuery: (result: NLQueryResult) => void
  clear: () => void
}

// Headless hook for NL query translation
export function useNLQueryTranslator({
  onQueryGenerated,
  onExecuteQuery,
  examples = [],
  schema,
  autoExecute = false
}: UseNLQueryTranslatorOptions): UseNLQueryTranslatorResult {
  const apiClient = useAPIClient()
  const [naturalLanguage, setNaturalLanguage] = useState('')
  const [result, setResult] = useState<NLQueryResult | null>(null)

  const aiSearchEngine = React.useMemo(() => new AISearchEngine(apiClient), [apiClient])

  const translateMutation = useMutation({
    mutationFn: async (query: string) => {
      return aiSearchEngine.translateNLToAPI({
        naturalLanguage: query,
        schema,
        examples
      })
    },
    onSuccess: (data) => {
      setResult(data)
      onQueryGenerated?.(data)
      
      if (autoExecute) {
        executeMutation.mutate(data)
      }
    }
  })

  const executeMutation = useMutation({
    mutationFn: async (queryResult: NLQueryResult) => {
      const { endpoint, method, params, body } = queryResult.apiQuery
      
      switch (method.toLowerCase()) {
        case 'get':
          return apiClient.get(endpoint, params)
        case 'post':
          return apiClient.post(endpoint, body)
        case 'put':
          return apiClient.put(endpoint, body)
        case 'patch':
          return apiClient.patch(endpoint, body)
        case 'delete':
          return apiClient.delete(endpoint)
        default:
          throw new Error(`Unsupported method: ${method}`)
      }
    },
    onSuccess: (_data, variables) => {
      onExecuteQuery?.(variables)
    }
  })

  const translate = (query: string) => {
    setNaturalLanguage(query)
    translateMutation.mutate(query)
  }

  const executeQuery = (queryResult: NLQueryResult) => {
    executeMutation.mutate(queryResult)
  }

  const clear = () => {
    setNaturalLanguage('')
    setResult(null)
    translateMutation.reset()
    executeMutation.reset()
  }

  return {
    naturalLanguage,
    setNaturalLanguage,
    result,
    isTranslating: translateMutation.isPending,
    isExecuting: executeMutation.isPending,
    error: translateMutation.error || executeMutation.error,
    translate,
    executeQuery,
    clear
  }
}

// Default examples
const defaultExamples = [
  { nl: "Show me all users", api: "GET /api/users" },
  { nl: "Get users created last week", api: "GET /api/users?created_after=2024-12-08" },
  { nl: "Find products with price less than 100", api: "GET /api/products?price_lt=100" },
  { nl: "Create a new user", api: "POST /api/users" },
  { nl: "Update user with id 123", api: "PUT /api/users/123" },
  { nl: "Delete product 456", api: "DELETE /api/products/456" }
]

// NL Query Translator component
export function NLQueryTranslator({
  onQueryGenerated,
  onExecuteQuery,
  placeholder = "Describe what you want to do in natural language...",
  examples = defaultExamples,
  schema,
  className = '',
  showExamples = true,
  autoExecute = false
}: NLQueryTranslatorProps) {
  const {
    naturalLanguage,
    setNaturalLanguage,
    result,
    isTranslating,
    isExecuting,
    error,
    translate,
    executeQuery,
    clear
  } = useNLQueryTranslator({
    onQueryGenerated,
    onExecuteQuery,
    examples,
    schema,
    autoExecute
  })

  const [showAllExamples, setShowAllExamples] = useState(false)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (naturalLanguage.trim()) {
      translate(naturalLanguage.trim())
    }
  }

  const handleExampleClick = (example: { nl: string; api: string }) => {
    setNaturalLanguage(example.nl)
    translate(example.nl)
  }

  return (
    <div className={`nl-query-translator ${className}`}>
      {/* Input Form */}
      <form onSubmit={handleSubmit} className="mb-6">
        <div className="flex gap-2">
          <input
            type="text"
            value={naturalLanguage}
            onChange={(e) => setNaturalLanguage(e.target.value)}
            placeholder={placeholder}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            disabled={isTranslating}
          />
          <button
            type="submit"
            disabled={!naturalLanguage.trim() || isTranslating}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isTranslating ? 'Translating...' : 'Translate'}
          </button>
          {(naturalLanguage || result) && (
            <button
              type="button"
              onClick={clear}
              className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
            >
              Clear
            </button>
          )}
        </div>
      </form>

      {/* Examples */}
      {showExamples && examples.length > 0 && (
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-medium text-gray-700">Examples:</h3>
            {examples.length > 3 && (
              <button
                onClick={() => setShowAllExamples(!showAllExamples)}
                className="text-sm text-blue-600 hover:text-blue-800"
              >
                {showAllExamples ? 'Show less' : 'Show more'}
              </button>
            )}
          </div>
          <div className="grid gap-2">
            {(showAllExamples ? examples : examples.slice(0, 3)).map((example, index) => (
              <button
                key={index}
                onClick={() => handleExampleClick(example)}
                className="text-left p-3 bg-gray-50 hover:bg-gray-100 rounded-lg border border-gray-200 transition-colors"
              >
                <div className="text-sm text-gray-900">{example.nl}</div>
                <div className="text-xs text-gray-500 mt-1 font-mono">{example.api}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
          <h3 className="text-red-800 font-medium">Translation Error</h3>
          <p className="text-red-600 text-sm mt-1">{error.message}</p>
        </div>
      )}

      {/* Result */}
      {result && (
        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">Translation Result</h3>
            <div className="flex items-center gap-2">
              <span className={`px-2 py-1 text-xs rounded-full ${
                result.confidence > 0.7 
                  ? 'bg-green-100 text-green-800' 
                  : result.confidence > 0.5 
                    ? 'bg-yellow-100 text-yellow-800'
                    : 'bg-red-100 text-red-800'
              }`}>
                {(result.confidence * 100).toFixed(0)}% confidence
              </span>
            </div>
          </div>

          {/* Natural Language Query */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Natural Language:
            </label>
            <div className="p-3 bg-gray-50 rounded-lg text-sm text-gray-900">
              {result.naturalLanguage}
            </div>
          </div>

          {/* API Query */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Generated API Query:
            </label>
            <div className="p-3 bg-gray-900 text-green-400 rounded-lg font-mono text-sm">
              <div className="mb-2">
                <span className="text-blue-400">{result.apiQuery.method}</span>{' '}
                <span className="text-white">{result.apiQuery.endpoint}</span>
              </div>
              {result.apiQuery.params && (
                <div className="text-yellow-400">
                  Params: {JSON.stringify(result.apiQuery.params, null, 2)}
                </div>
              )}
              {result.apiQuery.body && (
                <div className="text-yellow-400">
                  Body: {JSON.stringify(result.apiQuery.body, null, 2)}
                </div>
              )}
            </div>
          </div>

          {/* Explanation */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Explanation:
            </label>
            <div className="p-3 bg-blue-50 rounded-lg text-sm text-blue-900">
              {result.explanation}
            </div>
          </div>

          {/* Execute Button */}
          {!autoExecute && (
            <div className="flex justify-end">
              <button
                onClick={() => executeQuery(result)}
                disabled={isExecuting}
                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isExecuting ? 'Executing...' : 'Execute Query'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default NLQueryTranslator