# System Architecture

## High-Level Overview

```mermaid
flowchart LR
    Client["React + TypeScript + Tailwind (Vite)"] -->|REST + JWT Bearer| API["Express.js Server"]
    API -->|Mongoose| DB[("MongoDB + GridFS (documents bucket)")]
    API -->|"@google/genai"| Gemini["Google Gemini API"]
```

## Frontend Architecture (`client/src/`)

- **State & Auth (`context/AuthContext.tsx`)**: Manages `user`, `token`, and `isAuthenticated` in React state backed by `localStorage`.
- **Navigation (`components/AppShell.tsx`, `App.tsx`)**: Protects authenticated views (`DashboardPage`, `DocumentsPage`, `ChatPage`, `HistoryPage`) and renders `LoginPage` / `RegisterPage` when unauthenticated.
- **Service Layer (`services/`)**: Encapsulates `fetch` calls to `/api/auth`, `/api/dashboard`, `/api/documents`, `/api/ask`, and `/api/history` using `VITE_API_BASE_URL`.

## Backend Architecture (`server/src/`)

- **Entry Point (`server.js`)**: Connects to MongoDB via `config/db.js` before starting Express with `cors()` and `express.json()`.
- **Middleware (`middleware/`)**:
  - `authMiddleware.js`: Verifies `Authorization: Bearer <token>` and attaches `req.user = decoded.userId`.
  - `uploadMiddleware.js`: Configures `multer.memoryStorage()` with 5 MB limits and extension/MIME filtering.
- **Controllers & Services**:
  - `authController.js`: Handles `/signup` and `/login`.
  - `documentController.js` + `documentService.js`: Extracts text directly from uploaded buffers (UTF-8 / `pdf-parse` with `%PDF-` signature validation), streams original files into MongoDB GridFS (`documents` bucket), serves preview/download streams (`GET /api/documents/:id/download`), and deletes both metadata and GridFS files.
  - `askController.js` + `aiService.js`: Validates ownership, sends document text + question to Gemini, and persists Q&A.
  - `historyController.js`: Queries `Conversation` with `documentId`, `search`, and pagination.
  - `dashboardController.js`: Aggregates counts and latest 5 records using `Promise.all`.

## MongoDB Models & Relationships

- **User**: `name`, `email` (unique), `passwordHash`, `timestamps`.
- **Document**: `name`, `originalName`, `fileType`, `fileSize`, `owner` (ref `User`), `gridFsFileId` (ObjectId in GridFS `documents` bucket), `extractedText`, `timestamps`.
- **Conversation**: `user` (ref `User`), `document` (ref `Document`), `question`, `response`, `timestamps`.
