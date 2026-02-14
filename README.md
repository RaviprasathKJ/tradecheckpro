# TradeCheckPro

Professional trading analytics and backtesting wizard built with React, TypeScript, and Vite.

## Highlights

- Multi-format file upload: CSV, Excel (`.xlsx`, `.xls`), and JSON
- Unified parsing utility returns `data`, `columns`, `rowCount`, `columnCount`, and `fileType`
- Step-by-step backtest wizard: upload → strategy → split → regime → friction → report
- Comparison page for evaluating multiple strategies
- Professional light UI with black accents; no gradients/animations
- Removed all Lovable branding and code

## Getting Started

### Prerequisites

- Node.js v18+ (recommended)
- npm
- Docker + Docker Compose (for the full stack setup)

### Installation

```sh
# Clone the repository
git clone <YOUR_GIT_URL>

# Navigate to the project directory
cd tradecheckpro

# Install dependencies
npm install

# Start the development server
npm run dev
```

The application runs at `http://localhost:8080` (see `vite.config.ts`).

### Run the full stack with Docker Compose

```sh
docker compose up --build
```

Services:

- Frontend (Vite): http://localhost:5173
- Node API: http://localhost:4000
- AI FastAPI service: http://localhost:8081
- Postgres: localhost:5432
- Redis: localhost:6379

> Set `OPENAI_API_KEY` (and optional `OPENAI_MODEL`) in your `.env` before running Compose.

### Run the full stack with Docker Compose

```sh
docker compose up --build
```

Services:

- Frontend (Vite): http://localhost:5173
- Node API: http://localhost:4000
- AI FastAPI service: http://localhost:8081
- Postgres: localhost:5432
- Redis: localhost:6379

> Set `OPENAI_API_KEY` (and optional `OPENAI_MODEL`) in your `.env` before running Compose.

### Testing

```sh
# Run the test suite
npm test -- --run

# Watch mode
npm run test:watch
```

Vitest is used for testing. The test environment includes polyfills for `File.text()` and `File.arrayBuffer()` to support parsing in jsdom.

## Backend (WIP)

The repository now includes a Node/Express backend scaffold under `server/` with Prisma (Postgres) and BullMQ. See `plans.md` for the roadmap.

### Backend prerequisites

- Postgres running locally (see `.env.example` for connection string format)
- Redis for the BullMQ queue
- Run `npm run prisma:generate` after editing `prisma/schema.prisma`

### Backend scripts

```
npm run server:dev   # start Express API with tsx watch
npm run worker       # start BullMQ worker process
npm run prisma:migrate
```

## Available Scripts

- `npm run dev` — Start development server
- `npm run build` — Build for production
- `npm run preview` — Preview production build
- `npm run lint` — Run ESLint
- `npm run test` — Run tests once
- `npm run test:watch` — Run tests in watch mode
- `npm run server:dev` — Run backend API with watch mode
- `npm run worker` — Run BullMQ worker (stub)
- `npm run prisma:migrate` — Run Prisma migration in dev

## Tech Stack

- React + TypeScript + Vite
- Tailwind CSS and shadcn/ui components
- React Router
- Zustand (client state)
- TanStack Query (server state)
- Recharts (charts)
- xlsx (Excel parsing)

## Key Files

- `apps/web/src/lib/fileParser.ts` — Unified parsers for CSV/Excel/JSON + helpers
- `apps/web/src/store/wizardStore.ts` — Zustand store and wizard state
- `apps/web/src/components/wizard/steps/UploadStep.tsx` — Upload UI with parsing and preview
- `apps/web/src/pages/Comparison.tsx` — Strategy comparison page
- `apps/api/src/routes/uploads.ts` — Upload API endpoint
- `apps/api/src/routes/runs.ts` — Backtest queue enqueuing & status
- `packages/shared/types.ts` — Contracts shared between apps

## Project Structure

```
apps/
├── web/         # React + Vite front-end
├── api/         # Node/Express + BullMQ back-end
└── ai/          # FastAPI AI assistants

packages/
└── shared/      # Cross-application TypeScript types

storage/         # Uploads + generated reports (gitignored)
dist/            # Front-end build output
```

## License

BSD 3-Clause — see `LICENSE`.
