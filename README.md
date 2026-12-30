# AI-Powered Knowledge Base Assistant

A full-stack web application that lets users upload documents (`.pdf`, `.txt`, `.md`), extract their text, and ask questions answered strictly from the uploaded document content using the Google Gemini API.

## Features

- **User Authentication**: Sign up and log in with JWT-based authentication and `bcryptjs` password hashing.
- **Dashboard**: View total uploaded documents, total questions asked, latest 5 uploads, and latest 5 conversations.
- **Document Management**: Upload `.pdf`, `.txt`, and `.md` files (max 5 MB), search by filename, filter by file type, preview extracted text, and delete documents.
- **AI Question Answering**: Select an uploaded document and ask questions answered by Google Gemini (`@google/genai`), with answers saved to MongoDB.
- **Conversation History**: View, search, filter by document, and paginate through past Q&A conversations.

## Technology Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4 (`@tailwindcss/vite`)
- **Backend**: Node.js (`v22.18.0`), Express.js (CommonJS)
- **Database**: MongoDB + Mongoose
- **Authentication**: JWT (`jsonwebtoken`), `bcryptjs`, `express-validator`
- **File & PDF Processing**: `multer`, `pdf-parse` (`2.4.5`)
- **AI Integration**: `@google/genai` (Google Gemini API)

## Project Structure

```text
knowledge-base-assistant/
├── .gitignore
├── README.md
├── ARCHITECTURE.md
├── AI_USAGE.md
├── DEBUG_NOTES.md
├── client/
│   ├── .env.example
│   ├── package.json
│   ├── vite.config.ts
│   └── src/
│       ├── components/       # AppShell, AuthLayout
│       ├── context/          # AuthContext
│       ├── pages/            # LoginPage, RegisterPage, DashboardPage, DocumentsPage, ChatPage, HistoryPage
│       ├── services/         # authService, dashboardService, documentService, chatService, historyService
│       ├── types/            # TypeScript interfaces
│       └── App.tsx
└── server/
    ├── .env.example
    ├── .gitignore
    ├── package.json
    └── src/
        ├── config/           # db.js
        ├── controllers/      # authController, dashboardController, documentController, askController, historyController
        ├── middleware/       # authMiddleware, uploadMiddleware
        ├── models/           # User, Document, Conversation
        ├── routes/           # authRoutes, dashboardRoutes, documentRoutes, askRoutes, historyRoutes
        ├── services/         # documentService, aiService
        └── server.js
```

## Prerequisites

- Node.js (v20+ recommended; verified on v22.18.0)
- MongoDB Community Server running locally on `127.0.0.1:27017`
- A Google Gemini API key

## Installation & Setup

### 1. Backend (`server/`)

```bash
cd server
npm install
```

Create `server/.env` based on `server/.env.example`:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/knowledge_base_assistant
JWT_SECRET=your_random_jwt_secret
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
```

Start the backend:

```bash
npm run dev
```

### 2. Frontend (`client/`)

```bash
cd client
npm install
```

Create `client/.env` based on `client/.env.example`:

```env
VITE_API_BASE_URL=http://localhost:5000
```

Start the frontend:

```bash
npm run dev
```

## API Endpoint Overview

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Server health check |
| `POST` | `/api/auth/signup` | Public | Register a new user |
| `POST` | `/api/auth/login` | Public | Log in and receive JWT |
| `GET` | `/api/dashboard` | Bearer | User stats, recent docs & conversations |
| `POST` | `/api/documents` | Bearer | Upload `.pdf`, `.txt`, or `.md` (max 5 MB) |
| `GET` | `/api/documents` | Bearer | List/search/filter user's documents |
| `GET` | `/api/documents/:id` | Bearer | Get document metadata and preview text |
| `DELETE` | `/api/documents/:id` | Bearer | Delete document record and physical file |
| `POST` | `/api/ask` | Bearer | Ask a question about a document via Gemini |
| `GET` | `/api/history` | Bearer | Paginated, searchable conversation history |

## Security Considerations

- Passwords are hashed with `bcryptjs` and never stored or returned in plain text.
- All document, AI, dashboard, and history endpoints require a valid JWT (`Authorization: Bearer <token>`) and scope queries to `req.user`.
- Uploaded files are stored in **MongoDB GridFS** (bucket `documents`) using `multer.memoryStorage()` so files persist across stateless deployments (e.g., Render free tier), with `crypto.randomUUID()` filenames, 5 MB size limits, extension/MIME checks, and `%PDF-` magic-byte verification.
- API keys and secrets are read from `.env` and never exposed in responses.

## Known Limitations

- **MongoDB Atlas Free Tier (M0)**: Storage is capped at 512 MB total across collections and GridFS chunks (`documents.files` and `documents.chunks`), so large volumes of uploaded files will consume quota quickly.
- Scanned/image-only PDFs without embedded text layers produce empty `extractedText`.
- Live Gemini API responses require a valid `GEMINI_API_KEY` in `server/.env`.
