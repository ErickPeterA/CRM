FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
COPY --from=builder --chown=node:node /app/.output ./.output
RUN mkdir -p /var/lib/resulta/support-attachments && chown node:node /var/lib/resulta/support-attachments && chmod 700 /var/lib/resulta/support-attachments
USER node
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
