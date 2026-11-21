FROM node:20.20

WORKDIR /app

ARG BUILD_REVISION=unknown
LABEL org.opencontainers.image.revision=$BUILD_REVISION

# Install dependencies
COPY package*.json ./
RUN npm ci

# Copy source code
COPY . .

ARG DATABASE_URL=postgresql://build:build@127.0.0.1:5432/build
ENV DATABASE_URL=$DATABASE_URL

# Generate Prisma Client
RUN npx prisma generate

# Build NestJS
RUN npm run build

EXPOSE 3000

CMD ["npm", "run", "start:prod"]
