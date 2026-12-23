# PixelIT Recruitments

Official recruitment platform for **PixelIT** (Kalasalingam Academy of Research and Education), designed as a sister application to **PixelIT Registrations** (`https://pixelitregistrations.vercel.app/`).

See [`DESIGN_REFERENCE.md`](./DESIGN_REFERENCE.md) for the complete Phase 0 design audit and extracted tokens.

## Architecture

- **`FRONTEND/`** — React.js (JavaScript), Vite, Tailwind CSS v4, React Router, Lucide React, Framer Motion, React Bits-inspired ambient `Aurora`, `SpotlightCard`, and `BlurText` enhancements.
- **`BACKEND/`** — Node.js, Express.js REST API, Mongoose ODM, Zod validation, Helmet, CORS, rate limiting, bcryptjs, JWT + HttpOnly cookie auth, optional Nodemailer email notifications.
- **Database** — Dedicated MongoDB Atlas database (`pixelit_recruitments`). **Never** reuse PixelIT Registrations' production database or collections.

## Local Setup

### 1. Backend
```bash
cd BACKEND
cp .env.example .env
# Edit .env with your MongoDB URI, strong JWT_SECRET, TRACKING_TOKEN_SECRET,
# and optional one-time SEED_ADMIN_* credentials.
npm install
npm run seed
npm run dev
```

### 2. Frontend
```bash
cd FRONTEND
cp .env.example .env
# VITE_API_BASE_URL=http://localhost:5000/api/v1
npm install
npm run dev
```

### 3. Tests
```bash
cd BACKEND
npm test
```

## Security Highlights
- **Zero hardcoded credentials** — initial superadmin is only created if `SEED_ADMIN_*` env vars are provided when running `npm run seed`.
- **Database-level duplicate prevention** — compound unique indexes on `(cycle, personalInfo.collegeEmail)` and `(cycle, personalInfo.registerNumber)` plus `idempotencyKey`.
- **Private candidate tracking** — candidates can **never** look up an application with just an ID; requires either the one-time private tracking token (stored hashed with HMAC-SHA256) or a time-limited 6-digit email OTP.
- **RBAC** — `superadmin`, `admin`, and `reviewer` roles; only `admin`/`superadmin` can record final selection decisions, schedule interviews, modify recruitment configuration, or export CSVs.
- **Strict privacy** — internal notes, interviewer feedback, private decision reasons, MongoDB `_id`s, and secrets are never returned on public APIs.
- **Non-blocking notifications** — SMTP email failures never block application submissions; every notification has a unique `dedupeKey` and retry support.

## Deployment (Vercel + MongoDB Atlas)
1. **Database**: Create a dedicated `pixelit_recruitments` database in MongoDB Atlas and run `npm run seed` once against it with your `SEED_ADMIN_*` variables.
2. **Backend**: Deploy `BACKEND/` to Vercel (uses `api/index.js` + `vercel.json`) or Render/Railway. Set all env vars from `BACKEND/.env.example` with `NODE_ENV=production` and `FRONTEND_ORIGIN` pointing to your deployed frontend URL.
3. **Frontend**: Deploy `FRONTEND/` to Vercel with `VITE_API_BASE_URL` set to your deployed backend URL ending in `/api/v1`.
