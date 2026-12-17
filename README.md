# Document Signature App

A full-stack electronic document-signing MVP built with React, TypeScript, Vite, Express, MongoDB, JWT, Multer and pdf-lib.

## Features
- User registration and login with bcrypt password hashing and JWT authentication
- Private PDF upload and owner-scoped document listing/download
- Public, expiring tokenized signing links
- Typed signature capture and signature placement on a selected PDF page
- Signed PDF generation with pdf-lib
- Sign / reject workflow and audit events (timestamp, IP, user agent)
- Document status dashboard and audit history

> Security/legal note: this is a portfolio-grade electronic-signature workflow, not a qualified digital-signature or legally certified trust-service provider. A typed signature and audit log do not by themselves establish legal validity in every jurisdiction. Do not use it for high-value legal workflows without professional security, privacy and legal review.

## Requirements
- Node.js 20+
- MongoDB 7+ (local or Atlas)

## Run locally

### 1. Backend
```bash
cd backend
cp .env.example .env
npm install
npm run dev
```
Set `MONGODB_URI` and a long random `JWT_SECRET` in `.env`.

### 2. Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Open http://localhost:5173. The API defaults to http://localhost:5000.

## Main API
- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `POST /api/docs/upload`, `GET /api/docs`, `GET /api/docs/:id`, `GET /api/docs/:id/file`
- `POST /api/docs/:id/share`, `GET /api/public/:token`, `POST /api/public/:token/sign`, `POST /api/public/:token/reject`
- `GET /api/audit/:docId`

## Storage and deployment
Local files are stored in `backend/storage`. For production, replace local storage with private S3/Supabase buckets, use HTTPS, configure rate limiting and malware scanning, rotate refresh/access credentials, add email delivery, and set a persistent shared storage volume. Never expose the storage directory as a static public folder.
