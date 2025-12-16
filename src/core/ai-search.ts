import { APIClient } from './api-client'

export interface SemanticSearchOptions {
  query: string
  endpoint: string
  limit?: number
  threshold?: number
  fields?: string[]
}

export interface SemanticSearchResult<T = any> {
  item: T
  score: number
  highlights: string[]
}

export interface SemanticSearchResponse<T = any> {
  results: SemanticSearchResult<T>[]
  total: number
  query: string
  processingTime: number
}

export interface NLQueryOptions {
  naturalLanguage: string
  schema?: any
  examples?: Array<{ nl: string; api: string }>
}

export interface NLQueryResult {
  naturalLanguage: string
  apiQuery: {
    endpoint: string
    method: string
    params?: Record<string, any>
    body?: any
  }
  confidence: number
  explanation: string
}

export class AISearchEngine {
  private apiClient: APIClient

  constructor(apiClient: APIClient) {
    this.apiClient = apiClient
  }

  // Simple text similarity using cosine similarity
  private calculateSimilarity(text1: string, text2: string): number {
    const words1 = this.tokenize(text1.toLowerCase())
    const words2 = this.tokenize(text2.toLowerCase())
    
    const allWords = Array.from(new Set([...words1, ...words2]))
    const vector1 = allWords.map(word => words1.filter(w => w === word).length)
    const vector2 = allWords.map(word => words2.filter(w => w === word).length)
    
    return this.cosineSimilarity(vector1, vector2)
  }

  private tokenize(text: string): string[] {
    return text.match(/\b\w+\b/g) || []
  }

  private cosineSimilarity(a: number[], b: number[]): number {
    const dotProduct = a.reduce((sum, val, i) => sum + val * b[i], 0)
    const magnitudeA = Math.sqrt(a.reduce((sum, val) => sum + val * val, 0))
    const magnitudeB = Math.sqrt(b.reduce((sum, val) => sum + val * val, 0))
    
    if (magnitudeA === 0 || magnitudeB === 0) return 0
    return dotProduct / (magnitudeA * magnitudeB)
  }

  private extractSearchableText(item: any, fields?: string[]): string {
    if (fields) {
      return fields.map(field => this.getNestedValue(item, field)).filter(Boolean).join(' ')
    }
    
    // Extract all string values from the object
    const extractStrings = (obj: any): string[] => {
      const strings: string[] = []
      
      for (const value of Object.values(obj)) {
        if (typeof value === 'string') {
          strings.push(value)
        } else if (typeof value === 'object' && value !== null) {
          strings.push(...extractStrings(value))
        }
      }
      
      return strings
    }
    
    return extractStrings(item).join(' ')
  }

  private getNestedValue(obj: any, path: string): any {
    return path.split('.').reduce((current, key) => current?.[key], obj)
  }

  private highlightMatches(text: string, query: string): string[] {
    const queryWords = this.tokenize(query.toLowerCase())
    const textWords = this.tokenize(text.toLowerCase())
    const highlights: string[] = []
    
    for (const queryWord of queryWords) {
      const matchingWords = textWords.filter(word => 
        word.includes(queryWord) || queryWord.includes(word)
      )
      highlights.push(...matchingWords)
    }
    
    return Array.from(new Set(highlights))
  }

  async semanticSearch<T = any>({
    query,
    endpoint,
    limit = 10,
    threshold = 0.1,
    fields
  }: SemanticSearchOptions): Promise<SemanticSearchResponse<T>> {
    const startTime = Date.now()
    
    try {
      // Fetch all data from the endpoint
      const response = await this.apiClient.get<T[]>(endpoint)
      const data = Array.isArray(response.data) ? response.data : [response.data]
      
      // Calculate similarity scores
      const results: SemanticSearchResult<T>[] = []
      
      for (const item of data) {
        const searchableText = this.extractSearchableText(item, fields)
        const score = this.calculateSimilarity(query, searchableText)
        
        if (score >= threshold) {
          const highlights = this.highlightMatches(searchableText, query)
          results.push({ item, score, highlights })
        }
      }
      
      // Sort by score and limit results
      results.sort((a, b) => b.score - a.score)
      const limitedResults = results.slice(0, limit)
      
      const processingTime = Date.now() - startTime
      
      return {
        results: limitedResults,
        total: results.length,
        query,
        processingTime
      }
    } catch (error) {
      console.error('Semantic search error:', error)
      throw new Error(`Semantic search failed: ${error}`)
    }
  }

  // Natural Language to API Query Translation
  async translateNLToAPI({
    naturalLanguage,
    schema: _schema,
    examples: _examples = []
  }: NLQueryOptions): Promise<NLQueryResult> {
    // Simple pattern matching for common queries
    const patterns = [
      {
        pattern: /get|show|list|find|fetch/i,
        method: 'GET',
        confidence: 0.8
      },
      {
        pattern: /create|add|new|insert/i,
        method: 'POST',
        confidence: 0.8
      },
      {
        pattern: /update|edit|modify|change/i,
        method: 'PUT',
        confidence: 0.8
      },
      {
        pattern: /delete|remove/i,
        method: 'DELETE',
        confidence: 0.8
      }
    ]

    // Extract entities and parameters
    const entities = this.extractEntities(naturalLanguage)
    const timeFilters = this.extractTimeFilters(naturalLanguage)
    const sortOrder = this.extractSortOrder(naturalLanguage)
    
    // Determine method
    let method = 'GET'
    let confidence = 0.5
    
    for (const { pattern, method: patternMethod, confidence: patternConfidence } of patterns) {
      if (pattern.test(naturalLanguage)) {
        method = patternMethod
        confidence = patternConfidence
        break
      }
    }

    // Build endpoint and parameters
    let endpoint = '/api'
    const params: Record<string, any> = {}
    
    // Add entity-based endpoint
    if (entities.length > 0) {
      endpoint += `/${entities[0].toLowerCase()}`
    }
    
    // Add time filters
    if (timeFilters.after) {
      params.created_after = timeFilters.after
    }
    if (timeFilters.before) {
      params.created_before = timeFilters.before
    }
    
    // Add sorting
    if (sortOrder.field) {
      params.sortBy = sortOrder.field
      params.sortOrder = sortOrder.direction
    }
    
    // Add search query
    const searchTerms = this.extractSearchTerms(naturalLanguage, entities)
    if (searchTerms.length > 0) {
      params.q = searchTerms.join(' ')
    }

    const explanation = this.generateExplanation(naturalLanguage, method, endpoint, params)

    return {
      naturalLanguage,
      apiQuery: {
        endpoint,
        method,
        params: Object.keys(params).length > 0 ? params : undefined
      },
      confidence,
      explanation
    }
  }

  private extractEntities(text: string): string[] {
    // Simple entity extraction based on common nouns
    const commonEntities = ['user', 'users', 'product', 'products', 'order', 'orders', 'customer', 'customers']
    const words = this.tokenize(text.toLowerCase())
    
    return commonEntities.filter(entity => 
      words.some(word => word.includes(entity) || entity.includes(word))
    )
  }

  private extractTimeFilters(text: string): { after?: string; before?: string } {
    const timeFilters: { after?: string; before?: string } = {}
    
    // Simple time extraction patterns
    const lastWeekPattern = /last week|past week/i
    const lastMonthPattern = /last month|past month/i
    const todayPattern = /today/i
    const yesterdayPattern = /yesterday/i
    
    const now = new Date()
    
    if (lastWeekPattern.test(text)) {
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
      timeFilters.after = weekAgo.toISOString().split('T')[0]
    }
    
    if (lastMonthPattern.test(text)) {
      const monthAgo = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate())
      timeFilters.after = monthAgo.toISOString().split('T')[0]
    }
    
    if (todayPattern.test(text)) {
      timeFilters.after = now.toISOString().split('T')[0]
    }
    
    if (yesterdayPattern.test(text)) {
      const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000)
      timeFilters.after = yesterday.toISOString().split('T')[0]
      timeFilters.before = now.toISOString().split('T')[0]
    }
    
    return timeFilters
  }

  private extractSortOrder(text: string): { field?: string; direction: 'asc' | 'desc' } {
    const sortOrder: { field?: string; direction: 'asc' | 'desc' } = { direction: 'asc' }
    
    if (/newest|latest|recent/i.test(text)) {
      sortOrder.field = 'created_at'
      sortOrder.direction = 'desc'
    } else if (/oldest|earliest/i.test(text)) {
      sortOrder.field = 'created_at'
      sortOrder.direction = 'asc'
    } else if (/alphabetical|name/i.test(text)) {
      sortOrder.field = 'name'
      sortOrder.direction = 'asc'
    }
    
    return sortOrder
  }

  private extractSearchTerms(text: string, entities: string[]): string[] {
    const words = this.tokenize(text.toLowerCase())
    const stopWords = ['get', 'show', 'list', 'find', 'fetch', 'all', 'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by']
    const entityWords = entities.flatMap(entity => this.tokenize(entity.toLowerCase()))
    
    return words.filter(word => 
      !stopWords.includes(word) && 
      !entityWords.includes(word) &&
      word.length > 2
    )
  }

  private generateExplanation(nl: string, method: string, endpoint: string, params: Record<string, any>): string {
    let explanation = `Translated "${nl}" to ${method} ${endpoint}`
    
    if (params && Object.keys(params).length > 0) {
      const paramDescriptions = Object.entries(params).map(([key, value]) => `${key}=${value}`)
      explanation += ` with parameters: ${paramDescriptions.join(', ')}`
    }
    
    return explanation
  }
}

// Factory function
export const createAISearchEngine = (apiClient: APIClient): AISearchEngine => {
  return new AISearchEngine(apiClient)
}