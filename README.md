**Smart Resume Builder**

## Overview
Smart Resume Builder is a full‑stack web application that enables users to create, customize, and export professional resumes with real‑time preview. The project is designed around **data consistency**, **clean architecture**, and **reliable document generation**.

This application goes beyond basic CRUD operations by using a **snapshot‑based data model**, ensuring that resume content, layout, and exports always remain in sync.

---

## Key Features
- Interactive resume editor with live preview
- Multiple professional resume templates
- Drag‑and‑drop section reordering
- Enable/disable resume sections
- Autosave with reliable persistence
- Export resumes as **DOCX** and **PDF**
- ATS‑friendly structure

---

## Tech Stack

### Frontend
- React (JavaScript)
- Vite
- HTML5, CSS3
- React Hooks for state management

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose

---

## Core Design Principle

### Snapshot‑Based Architecture
The entire resume is treated as a **single snapshot object** containing:
- Resume content
- Section order and visibility
- Typography and layout settings

Instead of saving individual fields, the backend stores the **complete snapshot** on every save. This guarantees:
- No partial data loss
- Consistent preview and exports
- Predictable application behavior

---

## How It Works
1. User edits resume in the React editor
2. Frontend updates the snapshot state
3. Snapshot is sent to backend via API
4. Backend stores it as a MongoDB document
5. Same snapshot is used for reload and export

---

## Why This Design Matters
- Matches real‑world document behavior
- Prevents common drag‑and‑drop persistence bugs
- Makes future features easy to add (ATS scoring, versioning)

---

## Future Enhancements
- Resume versioning
- ATS keyword analysis
- Job‑specific resume tailoring
- User authentication
- Cover letter generation

---

## Conclusion
Smart Resume Builder demonstrates real‑world full‑stack engineering principles such as single source of truth, atomic data persistence, and scalable architecture. It is built as a foundation for a professional‑grade resume optimization platform.



**🔐 Security & Configuration Notice**

This project follows standard security practices for public repositories:
No secrets are committed to the source code.
All sensitive configuration (API keys, database URLs, admin keys) is managed using environment variables.
.env files are explicitly excluded via .gitignore.
The repository contains only sanitized, public-safe code suitable for learning, review, and demonstration purposes.
Debug logging avoids printing sensitive values; only presence checks are used where necessary.
Environment Variables Required
The following environment variables must be provided locally or via your deployment platform:

MONGO_URL=
GROQ_API_KEY=
ADMIN_API_KEY=
PORT=

**🛡️ Responsible Usage**

This project is intended for:
Educational use
Portfolio demonstration
Technical evaluation
It is not recommended to deploy this project to production without additional security hardening such as:
Rate limiting
Request validation
Authentication token rotation
Secure logging and monitoring


## Setup: accounts, cloud save, security

**Google login**
1. Google Cloud Console → APIs & Services → Credentials → Create *OAuth client ID* (Web application).
2. *Authorized JavaScript origins*: `http://localhost:5173` and your Netlify URL.
3. Copy the client ID into both env files below (same value).

**server/.env** (Render env vars in production) — see `server/.env.example`
`MONGO_URL`, `GROQ_API_KEY`, `GOOGLE_CLIENT_ID`, `JWT_SECRET` (32+ chars), `CLIENT_ORIGIN` (Netlify URL, comma-separated list allowed), `ADMIN_KEY`, `NODE_ENV=production`.
The server refuses to start if a required variable is missing.

**client/.env** (Netlify env vars in production) — see `client/.env.example`
`VITE_API_URL`, `VITE_GOOGLE_CLIENT_ID`.

**API**
- `POST /api/auth/google`, `GET /api/auth/me`
- `GET/POST /api/my-resumes`, `GET/PUT/DELETE /api/my-resumes/:id` (login, owner only)
- `POST /api/suggest`, `POST /api/match` (login required, 30 AI calls/hour/user)
- `GET /api/resumes`, `GET/DELETE /api/resumes/:id` (admin, `x-admin-key` header)
