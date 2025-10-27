# ================================
# 1️⃣ Base stage: dependencies
# ================================
FROM node:22.20.0-slim AS deps

# Install pnpm globally
RUN corepack enable && corepack prepare pnpm@latest --activate

# Set working directory
WORKDIR /app

# Copy only package files to install dependencies
COPY package.json pnpm-lock.yaml* ./

# Install dependencies (cached layer)
RUN pnpm install --frozen-lockfile

# ================================
# 2️⃣ Builder stage
# ================================
FROM node:22.20.0-slim AS builder

WORKDIR /app

# Enable pnpm
RUN corepack enable && corepack prepare pnpm@latest --activate

# Copy node_modules from deps
COPY --from=deps /app/node_modules ./node_modules

# Copy rest of the source code
COPY . .

# Build the Next.js app
RUN pnpm build

# ================================
# 3️⃣ Runtime stage
# ================================
FROM node:22.20.0-slim AS runner

WORKDIR /app

# Enable pnpm
RUN corepack enable && corepack prepare pnpm@latest --activate

ENV NODE_ENV=production
ENV PORT=3000

# Copy built output and dependencies
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/node_modules ./node_modules

# Expose port and run
EXPOSE 3000

CMD ["pnpm", "start"]