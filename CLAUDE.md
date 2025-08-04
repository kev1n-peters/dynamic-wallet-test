# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a Next.js application called "nextapp" that implements an embedded wallet system using Turnkey. It features:
- Next.js 15 with App Router
- TypeScript for type safety
- Prisma ORM with PostgreSQL database
- Turnkey SDK for wallet management
- Docker containerization with Kubernetes deployment
- Tilt for local development orchestration
- Bun as the package manager and runtime

## Essential Commands

### Development
```bash
# Start development server
bun dev

# Install dependencies
bun install

# Lint code
bun run lint

# Build for production
bun run build

# Start production server
bun run start
```

### Database Management
```bash
# Generate Prisma client
bunx prisma generate

# Push schema changes to database
bunx prisma db push

# Open Prisma Studio (database GUI)
bunx prisma studio --port 5555
```

### Container Development with Tilt
```bash
# Start Tilt (builds containers, deploys to K8s, watches for changes)
tilt up

# Run database migrations manually in Tilt
tilt trigger db-migrate

# Recreate environment secret from .env file
tilt trigger create-env-secret

# Run tests manually in Tilt
tilt trigger test
```

## Architecture Overview

### Core Stack
- **Frontend**: Next.js 15 App Router with React 19
- **Authentication**: Turnkey passkey-based authentication with JWT sessions
- **Database**: PostgreSQL with Prisma ORM
- **Wallet Infrastructure**: Turnkey SDK for embedded wallet creation and management
- **Deployment**: Docker containers orchestrated by Kubernetes

### Key Components

1. **Authentication Flow** (`src/app/api/auth/`)
   - Users authenticate via Turnkey passkeys
   - JWT tokens stored in httpOnly cookies for session management
   - Sub-organizations created per user in Turnkey

2. **Wallet Management** (`src/lib/turnkey-server.ts`)
   - Server-side Turnkey client using API keys
   - Creates sub-organizations with embedded wallets
   - Manages wallet operations through Turnkey API

3. **Database Schema** (`prisma/schema.prisma`)
   - User model linked to Turnkey sub-organization IDs
   - Wallet model supporting multiple wallet types (EXTERNAL, EMBEDDED, SMART)
   - Cascade deletion for data integrity

4. **Container Architecture**
   - Dockerfile uses Bun runtime with Prisma binaries for Linux
   - Kubernetes deployment (k8s/nextapp.yaml) with PostgreSQL service
   - Environment variables managed through K8s manifests

### API Routes Structure
- `/api/auth/sync-user` - Syncs Turnkey authentication with database
- `/api/wallets` - CRUD operations for user wallets
- `/api/admin/delete-sub-organization` - Admin endpoint for cleanup
- `/api/logout` - Session termination

### Development Workflow
The project uses Tilt for orchestrating the local development environment:
- Automatic Docker image rebuilds on file changes
- PostgreSQL database with persistent storage
- Port forwarding (app: 3000, postgres: 5432)
- Manual triggers for migrations and tests

### Environment Configuration

Environment variables are managed through a `.env` file (not committed to git):

1. **Copy `.env.example` to `.env`**:
   ```bash
   cp .env.example .env
   ```

2. **Fill in your actual values** in `.env`:
   - `DATABASE_URL` - PostgreSQL connection string (database name: nextapp)
   - `JWT_SECRET` - Secret key for JWT tokens (generate with `openssl rand -hex 64`)
   - `TURNKEY_API_PUBLIC_KEY` - Turnkey API public key
   - `TURNKEY_API_PRIVATE_KEY` - Turnkey API private key  
   - `NEXT_PUBLIC_ORGANIZATION_ID` - Turnkey organization ID
   - `NEXT_PUBLIC_BASE_URL` - Turnkey API base URL (default: https://api.turnkey.com)

3. **Kubernetes Secret Creation**:
   - Tilt automatically creates a Kubernetes Secret from `.env`
   - Secret name: `nextapp-env`
   - Recreated automatically when `.env` changes
   - Manual creation: `./scripts/create-env-secret.sh`