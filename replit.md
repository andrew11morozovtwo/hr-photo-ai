# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Hosts the **AI‑фото для личного дела** web app — a Russian-language HR tool that converts an uploaded employee photo into a formal portrait suitable for a personnel file (neutral background, even lighting, business‑appropriate look) using Gemini 2.5 Flash Image (image‑to‑image editing) while preserving the person's identity.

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

- `artifacts/api-server` — Express API server, mounted at `/api`. Provides `/api/process-photo` endpoint that calls Gemini 2.5 Flash Image with a system instruction enforcing identity preservation, neutral background, even lighting, and a formal HR‑file look.
- `artifacts/interior-redesign` — React+Vite web app at `/` (directory name kept for continuity; product is now the HR photo tool). Single‑page UI: upload an employee photo, optionally add HR wishes, see the formal portrait side‑by‑side, and download it. Light, corporate theme, Russian UI.

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
