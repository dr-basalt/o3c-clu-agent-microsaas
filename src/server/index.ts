import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { logger } from 'hono/logger'
import { serve } from '@hono/node-server'
import { APIDiscovery } from '../core/api-discovery.js'
import { createAPIClient } from '../core/api-client.js'

const app = new Hono()

// Middleware
app.use('*', cors({
  origin: '*',
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
}))

app.use('*', logger())

// Health check endpoint
app.get('/health', (c) => {
  return c.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  })
})

// Metrics endpoint (Prometheus format)
app.get('/metrics', (c) => {
  const metrics = `
# HELP api_requests_total Total number of API requests
# TYPE api_requests_total counter
api_requests_total 0

# HELP api_response_time_seconds API response time in seconds
# TYPE api_response_time_seconds histogram
api_response_time_seconds_bucket{le="0.1"} 0
api_response_time_seconds_bucket{le="0.5"} 0
api_response_time_seconds_bucket{le="1.0"} 0
api_response_time_seconds_bucket{le="+Inf"} 0
api_response_time_seconds_sum 0
api_response_time_seconds_count 0
`
  return c.text(metrics.trim())
})

// API discovery endpoint
app.post('/api/discover', async (c) => {
  try {
    const { specUrl, credentials } = await c.req.json()
    
    if (!specUrl || !credentials) {
      return c.json({ error: 'Missing specUrl or credentials' }, 400)
    }

    const discovery = new APIDiscovery({
      specUrl,
      credentials,
      outputDir: './src/types/generated'
    })

    const spec = await discovery.fetchOpenAPISpec()
    const generated = await discovery.getGeneratedFiles()

    return c.json({
      success: true,
      spec: {
        title: spec.info.title,
        version: spec.info.version,
        pathCount: Object.keys(spec.paths || {}).length
      }
    })
  } catch (error) {
    console.error('Discovery error:', error)
    return c.json({ 
      error: 'Failed to discover API',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, 500)
  }
})

// Dynamic API proxy routes
app.all('/api/proxy/*', async (c) => {
  try {
    const path = c.req.path.replace('/api/proxy', '')
    const method = c.req.method.toLowerCase()
    
    // Get target API configuration from headers or environment
    const targetBaseURL = c.req.header('X-Target-API') || process.env.TARGET_API_URL
    const authToken = c.req.header('X-Auth-Token') || process.env.API_TOKEN
    
    if (!targetBaseURL) {
      return c.json({ error: 'Target API URL not specified' }, 400)
    }

    const apiClient = createAPIClient({
      baseURL: targetBaseURL,
      token: authToken
    })

    let response
    const body = method !== 'get' && method !== 'delete' ? await c.req.json().catch(() => null) : null
    const params = Object.fromEntries(c.req.url.split('?')[1]?.split('&').map(p => p.split('=')) || [])

    switch (method) {
      case 'get':
        response = await apiClient.get(path, params)
        break
      case 'post':
        response = await apiClient.post(path, body)
        break
      case 'put':
        response = await apiClient.put(path, body)
        break
      case 'patch':
        response = await apiClient.patch(path, body)
        break
      case 'delete':
        response = await apiClient.delete(path)
        break
      default:
        return c.json({ error: 'Method not allowed' }, 405)
    }

    return c.json(response.data, response.status as any)
  } catch (error) {
    console.error('Proxy error:', error)
    return c.json({ 
      error: 'Proxy request failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, 500)
  }
})

// OpenAPI spec re-export
app.get('/api/docs', async (c) => {
  try {
    const specPath = './src/types/generated/openapi-spec.json'
    const fs = await import('fs/promises')
    const spec = await fs.readFile(specPath, 'utf-8')
    return c.json(JSON.parse(spec))
  } catch (error) {
    return c.json({ 
      error: 'OpenAPI spec not found',
      message: 'Run API discovery first to generate the spec'
    }, 404)
  }
})

// Swagger UI endpoint
app.get('/docs', (c) => {
  const html = `
<!DOCTYPE html>
<html>
<head>
  <title>API Documentation</title>
  <link rel="stylesheet" type="text/css" href="https://unpkg.com/swagger-ui-dist@5.10.5/swagger-ui.css" />
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="https://unpkg.com/swagger-ui-dist@5.10.5/swagger-ui-bundle.js"></script>
  <script>
    SwaggerUIBundle({
      url: '/api/docs',
      dom_id: '#swagger-ui',
      presets: [
        SwaggerUIBundle.presets.apis,
        SwaggerUIBundle.presets.standalone
      ]
    })
  </script>
</body>
</html>
`
  return c.html(html)
})

// AI-powered search endpoint
app.post('/api/ai/search', async (c) => {
  try {
    const { query } = await c.req.json()
    
    if (!query) {
      return c.json({ error: 'Query is required' }, 400)
    }

    // TODO: Implement semantic search with vector embeddings
    // For now, return a placeholder response
    return c.json({
      query,
      results: [],
      message: 'AI search not yet implemented'
    })
  } catch (error) {
    return c.json({ 
      error: 'AI search failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, 500)
  }
})

// Natural language to API query endpoint
app.post('/api/ai/query', async (c) => {
  try {
    const { naturalLanguage } = await c.req.json()
    
    if (!naturalLanguage) {
      return c.json({ error: 'Natural language query is required' }, 400)
    }

    // TODO: Implement NL to API query translation
    // For now, return a placeholder response
    return c.json({
      naturalLanguage,
      apiQuery: null,
      message: 'NL to API query translation not yet implemented'
    })
  } catch (error) {
    return c.json({ 
      error: 'Query translation failed',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, 500)
  }
})

// Start server
const port = parseInt(process.env.PORT || '12000')

console.log(`🚀 Starting API-First Micro SaaS server on port ${port}`)

serve({
  fetch: app.fetch,
  port
}, (info) => {
  console.log(`✅ Server running at http://localhost:${info.port}`)
  console.log(`📚 API Documentation: http://localhost:${info.port}/docs`)
  console.log(`🔍 Health Check: http://localhost:${info.port}/health`)
})

export default app