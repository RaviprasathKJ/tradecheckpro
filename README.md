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

### Testing

```sh
# Run the test suite
npm test -- --run

# Watch mode
npm run test:watch
```

Vitest is used for testing. The test environment includes polyfills for `File.text()` and `File.arrayBuffer()` to support parsing in jsdom.

## Available Scripts

- `npm run dev` — Start development server
- `npm run build` — Build for production
- `npm run preview` — Preview production build
- `npm run lint` — Run ESLint
- `npm run test` — Run tests once
- `npm run test:watch` — Run tests in watch mode

## Tech Stack

- React + TypeScript + Vite
- Tailwind CSS and shadcn/ui components
- React Router
- Zustand (client state)
- TanStack Query (server state)
- Recharts (charts)
- xlsx (Excel parsing)

## Key Files

- `src/lib/fileParser.ts` — Unified parsers for CSV/Excel/JSON + helpers
- `src/store/wizardStore.ts` — Zustand store and wizard state
- `src/components/wizard/steps/UploadStep.tsx` — Upload UI with parsing and preview
- `src/pages/Comparison.tsx` — Strategy comparison page
- `index.html` — App shell; includes SVG favicon

## Project Structure

```
src/
├── components/          # UI components
│   └── wizard/          # Backtest wizard components
├── lib/                 # Utilities (parsers, helpers)
├── pages/               # Route-level pages
├── store/               # Zustand store(s)
└── test/                # Vitest tests and setup
```

## License

BSD 3-Clause — see `LICENSE`.
