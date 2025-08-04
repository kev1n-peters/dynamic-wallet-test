# NextApp - Turnkey Embedded Wallet Demo

This is a Next.js application demonstrating embedded wallet functionality using Turnkey's passkey-based authentication system. Users can create and manage Ethereum wallets through a secure, passwordless authentication flow.

## 🔐 Authentication Flow

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   User visits   │───▶│   Landing Page   │───▶│ Click "Sign In" │
│   localhost:3000│    │   (src/app/      │    │  or "Sign Up"   │
└─────────────────┘    │    page.tsx)     │    └─────────────────┘
                       └──────────────────┘             │
                                                        ▼
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│  Create/Verify  │◀───│  Turnkey Auth    │◀───│  Passkey Auth   │
│  Sub-Org & User │    │   Component      │    │   (WebAuthn)    │
│  in Turnkey     │    │  (@turnkey/sdk)  │    │                 │
└─────────────────┘    └──────────────────┘    └─────────────────┘
         │                                                 │
         ▼                                                 ▼
┌─────────────────┐                             ┌─────────────────┐
│  Auth Success   │                             │  Auth Failure   │
│  Returns Session│                             │  Show Error     │
│  (orgId, userId)│                             │  Message        │
└─────────────────┘                             └─────────────────┘
         │                                                 │
         ▼                                                 ▼
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│  Call Backend   │───▶│  /api/auth/      │───▶│   User stays    │
│  sync-user API  │    │   sync-user      │    │  on login page  │
│                 │    │                  │    │                 │
└─────────────────┘    └──────────────────┘    └─────────────────┘
         │                        │
         ▼                        ▼
┌─────────────────┐    ┌──────────────────┐
│ Check if user   │    │  Database Error  │
│ exists in DB    │    │  Show error msg  │
│ (turnkeySubOrg) │    │                  │
└─────────────────┘    └──────────────────┘
         │
    ┌────▼─────┐
    │   Exists?│
    └────┬─────┘
         │
    ┌────▼─────┐              ┌─────────────────┐
    │    No    │─────────────▶│  Create new     │
    └──────────┘              │  user record    │
         │                    │  in database    │
    ┌────▼─────┐              └─────────────────┘
    │   Yes    │                       │
    └──────────┘                       ▼
         │                    ┌─────────────────┐
         └───────────────────▶│  Generate JWT   │
                              │  session token  │
                              └─────────────────┘
                                       │
                                       ▼
                              ┌─────────────────┐
                              │  Set httpOnly   │
                              │  cookie with    │
                              │  JWT token      │
                              └─────────────────┘
                                       │
                                       ▼
                              ┌─────────────────┐
                              │  Redirect to    │
                              │  /dashboard     │
                              └─────────────────┘
                                       │
                                       ▼
                              ┌─────────────────┐
                              │  Dashboard      │
                              │  - View wallets │
                              │  - Create new   │
                              │  - Manage funds │
                              └─────────────────┘
```

## 🏗️ Architecture Overview

- **Frontend**: Next.js 15 with App Router and React 19
- **Authentication**: Turnkey SDK with passkey-based auth (WebAuthn)
- **Database**: PostgreSQL with Prisma ORM
- **Wallet Management**: Turnkey embedded wallets
- **Session Management**: JWT tokens in httpOnly cookies
- **Development**: Docker + Kubernetes with Tilt orchestration

## 🚀 Quick Start

### Prerequisites

- [Bun](https://bun.sh/) installed
- [Docker Desktop](https://www.docker.com/products/docker-desktop) running
- [Tilt](https://tilt.dev/) installed
- [kubectl](https://kubernetes.io/docs/tasks/tools/) configured

### Setup

1. **Clone and install dependencies**:

   ```bash
   git clone <repo-url>
   cd nextapp
   bun install
   ```

2. **Configure environment**:

   ```bash
   cp .env.example .env
   # Edit .env with your Turnkey credentials
   ```

3. **Start development environment**:

   ```bash
   tilt up
   ```

4. **Access the application**:
   - App: http://localhost:3000
   - Database UI: http://localhost:5555 (Prisma Studio)

## 📝 Environment Variables

Required variables (copy from `.env.example` and fill in real values):

- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - Secret key for JWT tokens (generate with `openssl rand -hex 64`)
- `TURNKEY_API_PUBLIC_KEY` - Your Turnkey API public key
- `TURNKEY_API_PRIVATE_KEY` - Your Turnkey API private key
- `NEXT_PUBLIC_ORGANIZATION_ID` - Your Turnkey organization ID
- `NEXT_PUBLIC_BASE_URL` - Turnkey API base URL (default: https://api.turnkey.com)

## 🔧 Development Commands

```bash
# Start development server (local)
bun dev

# Build for production
bun run build

# Start production server
bun run start

# Run linting
bun run lint

# Database operations
bunx prisma generate          # Generate Prisma client
bunx prisma db push          # Push schema to database
bunx prisma studio           # Open database GUI

# Tilt operations
tilt up                      # Start full development environment
tilt down                    # Stop all services
tilt trigger db-migrate      # Run database migrations
tilt trigger create-env-secret # Recreate environment secret
```

## 🗄️ Database Schema

- **User**: Stores user information linked to Turnkey sub-organization IDs
- **Wallet**: Stores wallet information with support for multiple wallet types:
  - `EXTERNAL`: MetaMask, WalletConnect, etc.
  - `EMBEDDED`: Turnkey embedded wallets
  - `SMART`: Smart contract wallets

## 🔒 Security Features

- **Passkey Authentication**: Passwordless login using WebAuthn
- **JWT Sessions**: Secure session management with httpOnly cookies
- **Environment Isolation**: Secrets managed through Kubernetes Secrets
- **Sub-Organization Isolation**: Each user gets their own Turnkey sub-organization
- **Type Safety**: Full TypeScript coverage with strict mode

## 📚 API Endpoints

- `POST /api/auth/sync-user` - Sync Turnkey authentication with database
- `GET /api/wallets` - Get user's wallets
- `POST /api/wallets` - Create a new wallet
- `POST /api/logout` - Clear session and logout
- `POST /api/admin/delete-sub-organization` - Admin endpoint for cleanup

## 🚢 Deployment

The application is containerized and ready for Kubernetes deployment:

- **Docker**: Multi-stage build with Bun runtime
- **Kubernetes**: Deployment and service configs in `k8s/`
- **Environment Management**: Secrets automatically created from `.env`
- **Health Checks**: Liveness and readiness probes configured

## 📖 Learn More

- [Turnkey Documentation](https://docs.turnkey.com/)
- [Next.js Documentation](https://nextjs.org/docs)
- [Prisma Documentation](https://www.prisma.io/docs)
- [Tilt Documentation](https://docs.tilt.dev/)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request
