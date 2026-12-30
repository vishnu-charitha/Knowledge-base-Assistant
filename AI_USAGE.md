# AI Usage Disclosure

## Tools Used
- **Antigravity**: Used as an interactive coding assistant for scaffolding modules, implementing endpoints and React pages, and running verification checks.

## Tasks Where AI Assistance Was Used
- Configuring Tailwind CSS v4 (`@tailwindcss/vite`) and Vite.
- Scaffolding Express routes, controllers, Mongoose models, and middleware.
- Implementing React + TypeScript pages (`LoginPage`, `RegisterPage`, `DashboardPage`, `DocumentsPage`, `ChatPage`, `HistoryPage`) and service layers.
- Writing integration test scripts and running TypeScript/Vite production builds.

## Review, Debugging, and Verification
- Every generated file was reviewed and verified against the assessment requirements.
- Syntax checks (`node --check`), TypeScript checks (`npx tsc --noEmit`), and Vite production builds (`npm run build`) were executed after each milestone.
- Live API integration tests were run against local MongoDB and Express for authentication, document upload/extraction/deletion, history filtering/pagination, and dashboard aggregation.
- Manual/assisted debugging resolved `pdf-parse` v2.x API compatibility (`PDFParse` class vs v1 function) and TypeScript unused-symbol build errors (`TS6133`).
