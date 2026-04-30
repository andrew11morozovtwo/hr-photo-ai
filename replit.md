# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Hosts the **AI-дизайн интерьера** web app — a Russian-language tool for AI-powered interior redesign from a room photo using Gemini 2.5 Flash Image (image-to-image editing).

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM (provisioned, currently no schemas)
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite + Tailwind v4 + shadcn/ui + framer-motion
- **AI**: Gemini via Replit AI Integrations (`@workspace/integrations-gemini-ai`)

## Artifacts

- `artifacts/api-server` — Express API server, mounted at `/api`. Provides `/api/redesign` endpoint that calls Gemini 2.5 Flash Image with the system instruction enforcing image-to-image editing (preserves room geometry, walls, windows, doors, perspective).
- `artifacts/interior-redesign` — React+Vite web app at `/`. Single-page tool: upload a room photo, describe the desired interior style in Russian, see the redesigned result side-by-side. Light theme, Russian UI.

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
