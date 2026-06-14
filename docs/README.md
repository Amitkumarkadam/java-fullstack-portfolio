# Smart Notes – Serverless Note Management System

> A production-ready, full-stack serverless application built with **React.js** and **AWS** (Lambda · DynamoDB · S3 · API Gateway).

---

## Table of Contents

1. [Features](#features)
2. [Tech Stack](#tech-stack)
3. [Project Structure](#project-structure)
4. [Quick Start (Local Dev)](#quick-start-local-dev)
5. [Environment Variables](#environment-variables)
6. [AWS Deployment](#aws-deployment)
7. [API Reference](#api-reference)
8. [DynamoDB Schema](#dynamodb-schema)
9. [Architecture](#architecture)
10. [Sample Test Data](#sample-test-data)
11. [Security Notes](#security-notes)

---

## Features

| Feature | Description |
|---|---|
| 📝 Create Notes | Title, content, category, tags, optional attachment |
| 📋 Dashboard | Stats cards, search, filter by category, sort, pagination |
| 🔍 Search | Full-text search across title, content, category, tags |
| ✏️ Edit Notes | Update any field, replace attachment |
| 🗑️ Delete Notes | Confirmation dialog, removes DynamoDB record + S3 file |
| 📎 Attachments | Images, PDFs, DOCX – direct browser→S3 upload via pre-signed URL |
| 📱 Responsive | Mobile-first design with MUI v5 |
| 🌙 Dark Theme | Premium dark UI with gradient accents |

---

## Tech Stack

### Frontend
| Tech | Version | Role |
|---|---|---|
| React | 18.x | UI framework |
| React Router | 6.x | Client-side routing |
| Material UI | 5.x | Component library |
| Axios | 1.x | HTTP client |
| Day.js | 1.x | Date formatting |

### Backend (AWS)
| Service | Role |
|---|---|
| **API Gateway** | REST API endpoint, CORS |
| **Lambda (Node.js 20)** | Business logic (7 functions) |
| **DynamoDB** | Note storage |
| **S3** | File attachment storage |
| **IAM** | Role-based access control |

---

## Project Structure

```
Assignment/
├── frontend/                    # React application
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar/          # Sticky responsive nav
│   │   │   ├── NoteCard/        # Card with hover effects
│   │   │   ├── SearchBar/       # Debounced search input
│   │   │   ├── Loader/          # Spinner + skeleton
│   │   │   ├── ConfirmDialog/   # Delete confirmation
│   │   │   └── TagInput/        # Chip tag input
│   │   ├── pages/
│   │   │   ├── Dashboard/       # Main listing + stats
│   │   │   ├── CreateNote/      # Create form + upload
│   │   │   ├── NoteDetails/     # Full note view
│   │   │   └── EditNote/        # Edit form
│   │   ├── services/
│   │   │   └── api.js           # Axios wrapper
│   │   ├── utils/
│   │   │   └── helpers.js       # Shared utilities
│   │   ├── App.js               # Theme + Router + Notifications
│   │   └── index.js
│   ├── .env.example
│   └── package.json
│
├── lambda/                      # AWS Lambda functions
│   ├── createNote.js
│   ├── getAllNotes.js
│   ├── getNoteById.js
│   ├── updateNote.js
│   ├── deleteNote.js
│   ├── uploadFile.js
│   ├── searchNotes.js
│   └── package.json
│
└── docs/
    ├── README.md                ← You are here
    ├── aws-setup-guide.md       # Step-by-step AWS setup
    ├── architecture-diagram.md  # Mermaid diagram
    └── sample-test-data.json    # Seed data
```

---

## Quick Start (Local Dev)

### Prerequisites
- Node.js ≥ 18
- AWS account with deployed backend (see [aws-setup-guide.md](./aws-setup-guide.md))

### Install & Run

```bash
# Clone / navigate to frontend
cd frontend

# Install dependencies
npm install

# Copy and fill environment variables
cp .env.example .env
# Edit .env with your API Gateway URL

# Start dev server
npm start
# → Opens http://localhost:3000
```

---

## Environment Variables

Create `frontend/.env` from `frontend/.env.example`:

```env
# Required – your deployed API Gateway URL
REACT_APP_API_BASE_URL=https://<api-id>.execute-api.<region>.amazonaws.com/prod

# Optional
REACT_APP_AWS_REGION=us-east-1
REACT_APP_S3_BUCKET=smart-notes-attachments
REACT_APP_NOTES_PER_PAGE=12
```

> **Never commit `.env` to version control.**

---

## AWS Deployment

Full step-by-step instructions: **[aws-setup-guide.md](./aws-setup-guide.md)**

High-level steps:
1. Create DynamoDB `Notes` table
2. Create S3 bucket for attachments
3. Create IAM role for Lambda
4. Deploy 7 Lambda functions
5. Create API Gateway REST API with 6 resources
6. Enable CORS on all endpoints
7. Build React app and upload to S3 static hosting

---

## API Reference

| Method | Path | Lambda | Description |
|---|---|---|---|
| `POST` | `/notes` | `createNote` | Create a note |
| `GET` | `/notes` | `getAllNotes` | List all notes |
| `GET` | `/notes/search?keyword=` | `searchNotes` | Search notes |
| `GET` | `/notes/{id}` | `getNoteById` | Get single note |
| `PUT` | `/notes/{id}` | `updateNote` | Update note |
| `DELETE` | `/notes/{id}` | `deleteNote` | Delete note + S3 file |
| `POST` | `/upload` | `uploadFile` | Get S3 pre-signed URL |

### Example: Create Note

**Request**
```json
POST /notes
{
  "title":    "AWS Learning Notes",
  "content":  "Lambda is a FaaS service...",
  "category": "Study",
  "tags":     ["AWS", "Lambda", "DynamoDB"],
  "attachmentUrl": "https://smart-notes-attachments.s3.amazonaws.com/uploads/abc.pdf"
}
```

**Response (201)**
```json
{
  "noteId":        "550e8400-e29b-41d4-a716-446655440000",
  "title":         "AWS Learning Notes",
  "content":       "Lambda is a FaaS service...",
  "category":      "Study",
  "tags":          ["AWS", "Lambda", "DynamoDB"],
  "attachmentUrl": "https://...",
  "createdAt":     "2026-01-01T10:00:00.000Z",
  "updatedAt":     "2026-01-01T10:00:00.000Z"
}
```

---

## DynamoDB Schema

**Table Name:** `Notes`

| Attribute | Type | Description |
|---|---|---|
| `noteId` *(PK)* | String | UUID v4 – partition key |
| `title` | String | Note title (max 100 chars) |
| `content` | String | Full note content |
| `category` | String | One of: Personal, Work, Study, Ideas, Other |
| `tags` | List\<String\> | Optional tags array |
| `attachmentUrl` | String | Full S3 URL or null |
| `createdAt` | String | ISO 8601 timestamp |
| `updatedAt` | String | ISO 8601 timestamp |

**Billing mode:** PAY_PER_REQUEST (on-demand)

---

## Architecture

See [architecture-diagram.md](./architecture-diagram.md) for the full Mermaid diagram.

```
Browser (React SPA on S3)
  │
  ▼  HTTPS
API Gateway  ──────────────────────────────┐
  │                                        │
  ├── POST /notes    → createNote Lambda   │
  ├── GET  /notes    → getAllNotes Lambda  │
  ├── GET  /search   → searchNotes Lambda  │
  ├── GET  /notes/id → getNoteById Lambda  │
  ├── PUT  /notes/id → updateNote Lambda   │
  ├── DEL  /notes/id → deleteNote Lambda   │
  └── POST /upload   → uploadFile Lambda  ─┘
         │                         │
         ▼                         ▼
      DynamoDB                  S3 Bucket
    (Notes table)            (Attachments)
```

---

## Security Notes

- **Pre-signed URLs** expire in 5 minutes – files upload directly from browser to S3
- **CORS** is configured to allow all origins (`*`) – restrict to your domain in production
- **IAM role** for Lambda has least-privilege access (DynamoDB + specific S3 bucket only)
- **Input validation** is performed in both React (client) and Lambda (server)
- For production: add **Amazon Cognito** authentication and restrict S3 bucket policy
