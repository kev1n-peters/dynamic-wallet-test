# Load environment variables from .env file
load('ext://dotenv', 'dotenv')
dotenv()

# Optional: Run tests
local_resource(
    'test',
    'bun test',
    deps=['src', 'app', 'components', 'lib', '__tests__', 'test'],
    # Make tests run after dependencies are installed
    resource_deps=['nextapp-dev-deps'],
    auto_init=False,  # Don't run tests automatically on startup
    trigger_mode=TRIGGER_MODE_MANUAL,  # Run tests manually
)# Tiltfile for Next.js with Bun

# Build the Docker image
docker_build(
    'nextapp',
    '.',
    dockerfile='./Dockerfile',
    # Pass build-time environment variables from .env file
    build_args={
        'NEXT_PUBLIC_ORGANIZATION_ID': os.getenv('NEXT_PUBLIC_ORGANIZATION_ID', ''),
        'NEXT_PUBLIC_BASE_URL': os.getenv('NEXT_PUBLIC_BASE_URL', 'https://api.turnkey.com'),
    },
    # Only rebuild when these files change (for better performance)
    only=[
        './package.json',
        './bun.lock',
        './next.config.ts',
        './tsconfig.json',
        './tailwind.config.js',  # if using Tailwind
        './eslint.config.mjs',
        './postcss.config.mjs',
        './prisma',
        './src',
        './app',
        './pages',
        './components',
        './lib',
        './public',
        './styles',
    ],
    # Ignore these files/directories
    ignore=[
        './.next',
        './node_modules',
        './.git',
        './README.md',
    ]
)

# Deploy the containers
k8s_yaml(['k8s/nextapp.yaml', 'k8s/postgres.yaml'])

# Create a port forward to access the app
k8s_resource(
    'nextapp',
    port_forwards='3000:3000',
    # Auto-rebuild when files change
    trigger_mode=TRIGGER_MODE_AUTO,
    # Make sure dependencies are ready before the app starts
    resource_deps=['postgres', 'db-migrate', 'create-env-secret'],
)

# PostgreSQL database resource
k8s_resource(
    'postgres',
    port_forwards='5432:5432',
    # Don't auto-rebuild postgres on file changes
    trigger_mode=TRIGGER_MODE_MANUAL,
)

# Create Kubernetes Secret from .env file (must be before db-migrate)
local_resource(
    'create-env-secret',
    './scripts/create-env-secret.sh',
    deps=['.env'],
    auto_init=True,  # Run on startup
    trigger_mode=TRIGGER_MODE_AUTO,  # Re-run when .env changes
)

# Optional: Add live reload for development
# This watches for file changes and triggers rebuilds
local_resource(
    'nextapp-dev-deps',
    'bun install',
    deps=['package.json', 'bun.lock'],
    # Run this before building the container
    resource_deps=[],
)

# Database migrations/setup (runs automatically after postgres)
local_resource(
    'db-migrate',
    'bunx prisma db push',
    deps=['prisma/schema.prisma'],
    resource_deps=['postgres'],  # Just need postgres to be ready
    auto_init=True,  # Run automatically on startup
    trigger_mode=TRIGGER_MODE_AUTO,  # Re-run when schema changes
)

# Optional: Generate Prisma client locally
local_resource(
    'prisma-generate',
    'bunx prisma generate',
    deps=['prisma/schema.prisma'],
    resource_deps=[],
    auto_init=True,  # Run on startup
    trigger_mode=TRIGGER_MODE_AUTO,
)

# Optional: View database in Prisma Studio
local_resource(
    'prisma-studio',
    serve_cmd='bunx prisma studio --port 5555',
    deps=['prisma/schema.prisma'],
    resource_deps=['postgres'],
    auto_init=False,
    trigger_mode=TRIGGER_MODE_MANUAL,
    serve_dir='.',
)
