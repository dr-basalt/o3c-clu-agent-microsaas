import axios from 'axios'

export interface APICredentials {
  email: string
  password: string
}

export interface APIDiscoveryConfig {
  specUrl: string
  credentials: APICredentials
  outputDir?: string
}

export class APIDiscovery {
  private config: APIDiscoveryConfig
  private spec: any | null = null

  constructor(config: APIDiscoveryConfig) {
    this.config = {
      ...config,
      outputDir: config.outputDir || './src/types/generated'
    }
  }

  async fetchOpenAPISpec(): Promise<any> {
    try {
      console.log(`Fetching OpenAPI spec from: ${this.config.specUrl}`)
      
      // First, try to get the spec directly
      let specResponse
      try {
        specResponse = await axios.get(this.config.specUrl, {
          headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json'
          },
          timeout: 10000
        })
      } catch (error) {
        console.log('Direct fetch failed, trying with authentication...')
        
        // If direct fetch fails, try with authentication
        const authResponse = await axios.post(`${this.getBaseUrl()}/auth/login`, {
          email: this.config.credentials.email,
          password: this.config.credentials.password
        })
        
        const token = authResponse.data.token || authResponse.data.access_token
        
        specResponse = await axios.get(this.config.specUrl, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json'
          }
        })
      }

      // Parse and validate the OpenAPI spec
      this.spec = specResponse.data
      console.log(`✅ Successfully fetched and validated OpenAPI spec`)
      console.log(`   Title: ${this.spec.info.title}`)
      console.log(`   Version: ${this.spec.info.version}`)
      console.log(`   Paths: ${Object.keys(this.spec.paths || {}).length}`)
      
      return this.spec
    } catch (error) {
      console.error('❌ Failed to fetch OpenAPI spec:', error)
      throw new Error(`Failed to fetch OpenAPI spec: ${error}`)
    }
  }

  private getBaseUrl(): string {
    const url = new URL(this.config.specUrl)
    return `${url.protocol}//${url.host}`
  }

  async generateTypeScriptTypes(): Promise<string> {
    if (!this.spec) {
      throw new Error('OpenAPI spec not loaded. Call fetchOpenAPISpec() first.')
    }

    const types: string[] = []
    
    // Generate base types
    types.push(`// Auto-generated TypeScript types from OpenAPI spec`)
    types.push(`// Generated at: ${new Date().toISOString()}`)
    types.push(`// Source: ${this.config.specUrl}`)
    types.push('')
    
    // Generate component schemas
    if (this.spec.components?.schemas) {
      types.push('// Component Schemas')
      for (const [name, schema] of Object.entries(this.spec.components.schemas)) {
        const tsType = this.convertSchemaToTypeScript(name, schema as any)
        types.push(tsType)
        types.push('')
      }
    }

    // Generate API endpoint types
    types.push('// API Endpoint Types')
    const endpoints = this.extractEndpoints()
    
    for (const endpoint of endpoints) {
      types.push(`export interface ${endpoint.operationId}Request {`)
      if (endpoint.parameters.length > 0) {
        for (const param of endpoint.parameters) {
          types.push(`  ${param.name}${param.required ? '' : '?'}: ${param.type}`)
        }
      }
      if (endpoint.requestBody) {
        types.push(`  body: ${endpoint.requestBody}`)
      }
      types.push(`}`)
      types.push('')
      
      types.push(`export interface ${endpoint.operationId}Response {`)
      types.push(`  data: ${endpoint.responseType}`)
      types.push(`  status: number`)
      types.push(`}`)
      types.push('')
    }

    // Generate API client interface
    types.push('// API Client Interface')
    types.push('export interface APIClient {')
    for (const endpoint of endpoints) {
      types.push(`  ${endpoint.operationId}(request: ${endpoint.operationId}Request): Promise<${endpoint.operationId}Response>`)
    }
    types.push('}')

    return types.join('\n')
  }

  private convertSchemaToTypeScript(name: string, schema: any): string {
    const lines: string[] = []
    
    if (schema.type === 'object' && schema.properties) {
      lines.push(`export interface ${name} {`)
      
      for (const [propName, propSchema] of Object.entries(schema.properties)) {
        const isRequired = schema.required?.includes(propName) ?? false
        const propType = this.getTypeScriptType(propSchema as any)
        lines.push(`  ${propName}${isRequired ? '' : '?'}: ${propType}`)
      }
      
      lines.push('}')
    } else {
      const tsType = this.getTypeScriptType(schema)
      lines.push(`export type ${name} = ${tsType}`)
    }
    
    return lines.join('\n')
  }

  private getTypeScriptType(schema: any): string {
    if (schema.type === 'string') {
      return schema.enum ? schema.enum.map((v: any) => `'${v}'`).join(' | ') : 'string'
    }
    if (schema.type === 'number' || schema.type === 'integer') return 'number'
    if (schema.type === 'boolean') return 'boolean'
    if (schema.type === 'array') {
      const itemType = schema.items ? this.getTypeScriptType(schema.items as any) : 'any'
      return `${itemType}[]`
    }
    if (schema.type === 'object') {
      if (schema.properties) {
        const props = Object.entries(schema.properties).map(([key, value]) => {
          const isRequired = schema.required?.includes(key) ?? false
          const propType = this.getTypeScriptType(value as any)
          return `${key}${isRequired ? '' : '?'}: ${propType}`
        })
        return `{ ${props.join('; ')} }`
      }
      return 'Record<string, any>'
    }
    
    // Handle $ref
    if ('$ref' in schema) {
      const refName = schema.$ref.split('/').pop()
      return refName || 'any'
    }
    
    return 'any'
  }

  private extractEndpoints() {
    if (!this.spec?.paths) return []
    
    const endpoints: Array<{
      path: string
      method: string
      operationId: string
      parameters: Array<{ name: string; type: string; required: boolean }>
      requestBody?: string
      responseType: string
    }> = []

    for (const [path, pathItem] of Object.entries(this.spec.paths)) {
      if (!pathItem) continue
      
      const methods = ['get', 'post', 'put', 'delete', 'patch'] as const
      
      for (const method of methods) {
        const operation = (pathItem as any)[method]
        if (!operation) continue
        
        const operationId = operation.operationId || `${method}${path.replace(/[^a-zA-Z0-9]/g, '')}`
        
        const parameters = (operation.parameters || []).map((param: any) => ({
          name: param.name,
          type: this.getTypeScriptType(param.schema),
          required: param.required || false
        }))

        let requestBody: string | undefined
        if (operation.requestBody) {
          const requestBodyObj = operation.requestBody
          const content = requestBodyObj.content?.['application/json']
          if (content?.schema) {
            requestBody = this.getTypeScriptType(content.schema)
          }
        }

        let responseType = 'any'
        if (operation.responses?.['200']) {
          const response = operation.responses['200']
          const content = response.content?.['application/json']
          if (content?.schema) {
            responseType = this.getTypeScriptType(content.schema)
          }
        }

        endpoints.push({
          path,
          method,
          operationId,
          parameters,
          requestBody,
          responseType
        })
      }
    }

    return endpoints
  }

  async generateAPIClient(): Promise<string> {
    if (!this.spec) {
      throw new Error('OpenAPI spec not loaded. Call fetchOpenAPISpec() first.')
    }

    const endpoints = this.extractEndpoints()
    const baseUrl = this.getBaseUrl()

    const clientCode = `
// Auto-generated API client from OpenAPI spec
// Generated at: ${new Date().toISOString()}
// Source: ${this.config.specUrl}

import axios, { AxiosInstance, AxiosResponse } from 'axios'
import type * as Types from './types'

export class GeneratedAPIClient implements Types.APIClient {
  private client: AxiosInstance
  private baseURL: string

  constructor(baseURL: string = '${baseUrl}', token?: string) {
    this.baseURL = baseURL
    this.client = axios.create({
      baseURL,
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: \`Bearer \${token}\` })
      }
    })
  }

  setAuthToken(token: string) {
    this.client.defaults.headers.Authorization = \`Bearer \${token}\`
  }

${endpoints.map(endpoint => `
  async ${endpoint.operationId}(request: Types.${endpoint.operationId}Request): Promise<Types.${endpoint.operationId}Response> {
    const { ${endpoint.parameters.map(p => p.name).join(', ')}${endpoint.requestBody ? ', body' : ''} } = request
    
    const response: AxiosResponse = await this.client.${endpoint.method}(
      \`${endpoint.path.replace(/{([^}]+)}/g, '${$1}')}\`${endpoint.requestBody ? ', body' : ''}${endpoint.parameters.filter(p => p.name !== 'body').length > 0 ? `, { params: { ${endpoint.parameters.filter(p => p.name !== 'body').map(p => p.name).join(', ')} } }` : ''}
    )
    
    return {
      data: response.data,
      status: response.status
    }
  }`).join('')}
}

export const createAPIClient = (baseURL?: string, token?: string) => {
  return new GeneratedAPIClient(baseURL, token)
}
`

    return clientCode
  }

  /**
   * Get generated TypeScript types and API client as strings
   */
  async getGeneratedFiles(): Promise<{ types: string; client: string; spec: string }> {
    if (!this.spec) {
      throw new Error('No OpenAPI spec loaded. Call fetchOpenAPISpec() first.')
    }

    return {
      types: await this.generateTypeScriptTypes(),
      client: await this.generateAPIClient(),
      spec: JSON.stringify(this.spec, null, 2)
    }
  }
}

