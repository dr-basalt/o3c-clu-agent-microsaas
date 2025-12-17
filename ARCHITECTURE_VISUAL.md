# 🏗️ Architecture Visuelle - API-First Micro SaaS

## 📋 Vue d'ensemble du Système

```
┌─────────────────────────────────────────────────────────────────┐
│                    🌐 API-FIRST MICRO SAAS                     │
│                     Multi-Platform Ready                        │
└─────────────────────────────────────────────────────────────────┘
                                    │
                    ┌───────────────┼───────────────┐
                    │               │               │
            ┌───────▼──────┐ ┌──────▼──────┐ ┌─────▼─────┐
            │   🔍 API     │ │  ⚡ TYPE     │ │ 🧠 AI     │
            │  DISCOVERY   │ │ GENERATION  │ │ FEATURES  │
            └──────────────┘ └─────────────┘ └───────────┘
```

## 🔄 Flux de Données

```
OpenAPI Spec URL
        │
        ▼
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│  📡 Fetch &     │───▶│  🔧 Parse &      │───▶│  📝 Generate    │
│  Authenticate   │    │  Validate Schema │    │  TypeScript     │
└─────────────────┘    └──────────────────┘    └─────────────────┘
        │                        │                        │
        ▼                        ▼                        ▼
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│  🎨 Render      │    │  🔍 AI Search    │    │  📊 Data Table  │
│  Components     │    │  Integration     │    │  Generation     │
└─────────────────┘    └──────────────────┘    └─────────────────┘
```

## 🏢 Structure des Composants

```
src/
├── 🎯 core/                    # Moteur principal
│   ├── api-discovery.ts        # 🔍 Découverte OpenAPI
│   ├── api-client.ts          # 🌐 Client HTTP typé
│   └── ai-search.ts           # 🧠 Moteur de recherche IA
│
├── 🎨 components/              # Composants React Headless
│   ├── DataTable.tsx          # 📊 Table de données
│   ├── FormGenerator.tsx      # 📝 Générateur de formulaires
│   ├── AISearch.tsx           # 🔍 Recherche sémantique
│   └── APIProvider.tsx        # 🔌 Contexte API
│
└── 🚀 server/                  # Passerelle API optionnelle
    └── index.ts               # 🌉 Proxy Hono
```

## 🐳 Déploiement Multi-Platform

```
                    ┌─────────────────────────────────┐
                    │        📦 SOURCE CODE           │
                    │     (GitHub Repository)         │
                    └─────────────────┬───────────────┘
                                      │
                    ┌─────────────────┼───────────────┐
                    │                 │               │
            ┌───────▼──────┐ ┌────────▼────────┐ ┌───▼────┐
            │   🐳 Docker  │ │  ☸️ Kubernetes  │ │ 🌊 PaaS │
            │              │ │                 │ │        │
            │ • Dockerfile │ │ • Deployments  │ │ • Coolify│
            │ • Compose    │ │ • Services     │ │ • Dokploy│
            │ • Multi-stage│ │ • Ingress      │ │ • Kubero │
            └──────────────┘ └─────────────────┘ └────────┘
```

## 🤖 Fonctionnalités IA

```
┌─────────────────────────────────────────────────────────────────┐
│                        🧠 AI LAYER                             │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  🔍 Semantic Search          🗣️ Natural Language               │
│  ┌─────────────────┐        ┌─────────────────────────────┐    │
│  │ "Find users     │───────▶│ GET /users?created_after=   │    │
│  │ created today"  │        │ 2024-12-15&status=active    │    │
│  └─────────────────┘        └─────────────────────────────┘    │
│                                                                 │
│  🎯 Smart Validation         📊 Auto-Suggestions               │
│  ┌─────────────────┐        ┌─────────────────────────────┐    │
│  │ Schema-based    │        │ Context-aware field         │    │
│  │ input checking  │        │ completion & hints          │    │
│  └─────────────────┘        └─────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────┘
```