# 🚀 API-First Micro SaaS

A composable, headless micro SaaS platform that automatically introspects OpenAPI/Swagger endpoints and generates TypeScript types, API clients, and UI components. Built for multi-platform deployment with AI-powered features.

## ✨ Features

### 🔍 **API Discovery & Introspection**
- Automatic OpenAPI/Swagger spec fetching and validation
- Dynamic TypeScript type generation
- Auto-generated API clients with full type safety
- Real-time schema introspection

### 🎨 **Headless UI Components**
- **DataTable**: Paginated, sortable, searchable data tables
- **FormGenerator**: Dynamic forms from schema definitions
- **AISearch**: Semantic search with highlighting
- **NLQueryTranslator**: Natural language to API query translation

### 🤖 **AI-First Features**
- Semantic search across API data
- Natural language query translation
- Intelligent form validation
- Auto-suggest based on schema constraints

### 🐋 **Multi-Platform Deployment**
- **Docker**: Multi-stage optimized containers
- **Kubernetes**: Complete manifests with Kustomize
- **Coolify**: Ready-to-deploy configuration
- **Dokploy**: Docker Compose setup
- **Kubero**: Native platform support
- **ArgoCD/Flux**: GitOps deployment

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Backend API   │    │   Target API    │
│   (React/TS)    │◄──►│   Gateway       │◄──►│   (OpenAPI)     │
│                 │    │   (Hono)        │    │                 │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Headless      │    │   Auto-Generated│    │   OpenAPI       │
│   Components    │    │   Routes        │    │   Spec          │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## 🚀 Quick Start

### 1. Installation

```bash
npm install @o3c/api-micro-saas
```

### 2. Basic Usage

```typescript
import { APIProvider, DataTable, useAPIClient } from '@o3c/api-micro-saas'

function App() {
  return (
    <APIProvider config={{ baseURL: 'https://api.example.com' }}>
      <DataTable
        endpoint="/users"
        columns={[
          { key: 'id', header: 'ID' },
          { key: 'name', header: 'Name' },
          { key: 'email', header: 'Email' }
        ]}
      />
    </APIProvider>
  )
}
```

### 3. API Discovery

```typescript
import { APIDiscovery } from '@o3c/api-micro-saas'

const discovery = new APIDiscovery({
  specUrl: 'https://api.example.com/swagger.json',
  credentials: {
    email: 'demo@o3c.dev',
    password: 'password123'
  }
})

// Generate types and client
await discovery.fetchOpenAPISpec()
await discovery.saveGeneratedFiles()
```

## 📦 Deployment

### Docker

```bash
# Build and run
docker build -t api-micro-saas .
docker run -p 3000:3000 \
  -e SWAGGER_URL=https://api.example.com/swagger.json \
  -e API_EMAIL=demo@o3c.dev \
  -e API_PASSWORD=password123 \
  api-micro-saas
```

### Docker Compose (Coolify/Dokploy)

```bash
# Set environment variables
export SWAGGER_URL=https://api.example.com/swagger.json
export API_EMAIL=demo@o3c.dev
export API_PASSWORD=password123

# Deploy
docker-compose up -d
```

### Kubernetes

```bash
# Apply manifests
kubectl apply -k kubernetes/

# Or use Kustomize with custom config
kustomize build kubernetes/ | kubectl apply -f -
```

### Kubero

```bash
# Deploy to Kubero platform
kubero deploy --config .kubero.yaml
```

### ArgoCD

```bash
# Apply ArgoCD application
kubectl apply -f argocd/application.yaml
```

## 🎯 Use Cases

### 1. **Headless Mode** (Library Usage)

```typescript
import { useDataTable, useAISearch } from '@o3c/api-micro-saas'

function CustomComponent() {
  const { data, isLoading, nextPage } = useDataTable({
    endpoint: '/api/users',
    apiClient: myApiClient
  })

  const { results, search } = useAISearch({
    endpoint: '/api/products',
    fields: ['name', 'description']
  })

  // Your custom UI implementation
}
```

### 2. **API Gateway Mode** (Standalone Service)

```bash
# Start the server
npm start

# Access endpoints
curl http://localhost:3000/api/proxy/users
curl http://localhost:3000/docs  # Swagger UI
curl http://localhost:3000/health
```

### 3. **AI-Powered Search**

```typescript
import { AISearch, NLQueryTranslator } from '@o3c/api-micro-saas'

function SmartInterface() {
  return (
    <div>
      <AISearch
        endpoint="/api/products"
        fields={['name', 'description', 'category']}
        onResultClick={(result) => console.log(result)}
      />
      
      <NLQueryTranslator
        onQueryGenerated={(query) => console.log(query)}
        examples={[
          { nl: "Show me all users", api: "GET /api/users" },
          { nl: "Find products under $50", api: "GET /api/products?price_lt=50" }
        ]}
      />
    </div>
  )
}
```

## 🔧 Configuration

### Environment Variables

```bash
# Required
SWAGGER_URL=https://api.example.com/swagger.json
API_EMAIL=demo@o3c.dev
API_PASSWORD=password123

# Optional
TARGET_API_URL=https://api.example.com
API_TOKEN=your-api-token
PORT=3000
NODE_ENV=production
```

### API Client Configuration

```typescript
const apiClient = createAPIClient({
  baseURL: 'https://api.example.com',
  token: 'your-auth-token',
  timeout: 10000
})
```

## 📚 API Reference

### Core Classes

#### `APIDiscovery`
Handles OpenAPI spec introspection and code generation.

```typescript
const discovery = new APIDiscovery({
  specUrl: string,
  credentials: { email: string, password: string },
  outputDir?: string
})

await discovery.fetchOpenAPISpec()
await discovery.generateTypeScriptTypes()
await discovery.generateAPIClient()
await discovery.saveGeneratedFiles()
```

#### `APIClient`
Type-safe HTTP client with built-in error handling.

```typescript
const client = new APIClient({
  baseURL: string,
  token?: string,
  timeout?: number
})

await client.get<T>(url, params)
await client.post<T>(url, data)
await client.paginate<T>(url, { page, limit })
```

### Hooks

#### `useDataTable<T>`
Headless data table with pagination, sorting, and filtering.

```typescript
const {
  data, total, page, isLoading,
  nextPage, prevPage, setSearch, setSort
} = useDataTable<User>({
  endpoint: '/api/users',
  apiClient,
  pageSize: 10
})
```

#### `useAISearch<T>`
Semantic search with real-time results.

```typescript
const {
  results, total, isLoading,
  search, clear
} = useAISearch<Product>({
  endpoint: '/api/products',
  fields: ['name', 'description'],
  threshold: 0.1
})
```

#### `useForm`
Dynamic form generation with validation.

```typescript
const {
  values, errors, isValid,
  setValue, handleSubmit
} = useForm({
  fields: [
    { name: 'email', type: 'email', required: true },
    { name: 'name', type: 'text', required: true }
  ],
  onSubmit: async (data) => { /* submit logic */ }
})
```

## 🔒 Security

- Non-root Docker containers
- Input validation and sanitization
- CORS configuration
- Rate limiting ready
- Secure secret management

## 📊 Monitoring

- Health check endpoint: `/health`
- Metrics endpoint: `/metrics` (Prometheus format)
- Request logging and error tracking
- Performance monitoring ready

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## 📄 License

MIT License - see [LICENSE](LICENSE) file for details.

## 🆘 Support

- 📖 [Documentation](https://docs.example.com)
- 💬 [Discord Community](https://discord.gg/example)
- 🐛 [Issue Tracker](https://github.com/dr-basalt/o3c-clu-agent-microsaas/issues)
- 📧 [Email Support](mailto:support@o3c.dev)

---

**Built with ❤️ by the O3C team**
