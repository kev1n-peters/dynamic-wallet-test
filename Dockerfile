# Use the official Bun image
FROM oven/bun:1

# Set working directory
WORKDIR /app

# Install OpenSSL for Prisma compatibility and build tools for native dependencies
RUN apt-get update -y && apt-get install -y \
    openssl \
    python3 \
    python3-pip \
    make \
    g++ \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

# Copy package files
COPY package.json bun.lock* ./

# Install all dependencies (including dev dependencies)
RUN bun install --frozen-lockfile

# Copy source code
COPY . .

# Accept build arguments for Next.js public variables
ARG NEXT_PUBLIC_DYNAMIC_ENVIRONMENT_ID

# Set build-time environment variables
ENV NEXT_PUBLIC_DYNAMIC_ENVIRONMENT_ID=$NEXT_PUBLIC_DYNAMIC_ENVIRONMENT_ID

# Generate Prisma client
RUN bunx prisma generate

# Set environment to production
ENV NODE_ENV=production

# Build the application
RUN bun run build

# Expose port
EXPOSE 3000

# Set runtime environment variables
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

# Start the application
CMD ["bun", "run", "start"]
