
# 🔐 SecureVault — Encrypted Document Vault

A full-stack encrypted document vault: files are AES-256-GCM encrypted at rest, organized
into folders with version history, and shared via expiring, optionally password-protected
links. Built with **Spring Boot (Java)** and **React + Tailwind**.

---

## 📁 Project structure

```
securevault/
├── backend/          Spring Boot REST API
│   ├── pom.xml
│   └── src/main/java/com/securevault/
│       ├── entity/        User, Document, DocumentVersion, Folder, ShareLink, AccessLog, RefreshToken
│       ├── repository/    JPA repositories
│       ├── service/       Auth, Document, Folder, ShareLink, Admin, RefreshToken
│       ├── controller/    Auth, Document, Folder, Share, Dashboard, Admin
│       ├── security/      JWT filter, JwtTokenProvider, UserPrincipal
│       ├── util/          FileEncryptionService (AES-GCM), RateLimiterService
│       ├── dto/           Request/response DTOs
│       ├── exception/     Custom exceptions + global handler
│       └── config/        SecurityConfig, DataInitializer (bootstrap admin)
└── frontend/         React + Vite + Tailwind SPA
    └── src/
        ├── context/       AuthContext (access + refresh token handling)
        ├── services/      api.js (axios, silent token refresh)
        ├── pages/         Login, Register, Dashboard, Documents, ShareLinks, Trash, Admin, Share (public)
        └── components/    Layout, FolderSidebar, GenerateLinkModal, VersionHistoryModal, VaultMark
```

---

## ✨ What's in this version

**Security**
- AES-256-GCM encryption at rest for every uploaded file, with a SHA-256 checksum stored for integrity checks
- Short-lived JWT access tokens (15 min) + rotating refresh tokens (7 days)
- Role-based access control (`USER` / `ADMIN`)
- Password-protected share links (BCrypt-hashed passcodes)
- In-memory rate limiting on public share/download endpoints

**Organization**
- Folders, with search + pagination across documents
- Document versioning — upload a new version, browse/download history
- Trash — soft delete, restore, permanent delete, and an automatic 30-day purge

**Admin**
- Bootstrap admin account created on first run (see below)
- Admin panel: view all users and documents, enable/disable accounts

---

## 🏗️ Architecture

```
React (port 3000)
    │  HTTP + Bearer access token (auto-refreshed)
    ▼
Spring Boot (port 8080)
    │
Controllers → Services → Repositories
    │
H2 in-memory DB + local filesystem (./uploads, ciphertext only)
```

---

## 🚀 Running it

**Backend**
```bash
cd backend
mvn spring-boot:run
```
On first startup a bootstrap admin account is created — check the console log for the
credentials (default `admin@securevault.local`, configurable in `application.properties`
as `app.admin.bootstrap-email` / `app.admin.bootstrap-password`). **Change this password
after your first login.**

**Frontend**
```bash
cd frontend
npm install
npm run dev
```

The app expects the backend on `http://localhost:8080` and itself runs on `http://localhost:3000`.

---

## 🔑 Encryption key (important)

`app.encryption.secret-key` in `application.properties` is a Base64 AES-256 key used to
encrypt every file at rest. The one checked in is for local development only — for any
real deployment, generate your own and inject it via an environment variable or secrets
manager, never commit it to source control:

```bash
python3 -c "import base64, os; print(base64.b64encode(os.urandom(32)).decode())"
```

---

## 🗄️ Database schema (high level)

| Table               | Key fields |
|---------------------|------------|
| users               | id, name, email, password (BCrypt), role, enabled |
| folders             | id, user_id (FK), name |
| documents           | id, user_id (FK), folder_id (FK, nullable), file_name, file_path, encryption_iv, checksum, current_version, deleted, deleted_at |
| document_versions   | id, document_id (FK), version_number, file_path, encryption_iv, checksum |
| share_links         | id, document_id (FK), token, expiry_time, access_count, password_hash |
| access_logs         | id, share_link_id (FK), accessed_at, status, ip_address, reason |
| refresh_tokens      | id, user_id (FK), token, expiry_date, revoked |

---


##Output (Screenshot)


<img width="1919" height="1021" alt="Screenshot 2026-07-24 111437" src="https://github.com/user-attachments/assets/7ac9c94a-2ecc-412d-b086-b48a6ade5905" />

<img width="1919" height="1022" alt="Screenshot 2026-07-24 111510" src="https://github.com/user-attachments/assets/16c07ba1-2793-457d-bee9-fffc2f0fd0c8" />

<img width="1919" height="1021" alt="Screenshot 2026-07-24 111544" src="https://github.com/user-attachments/assets/9e0a3ef9-b82b-4dc9-9bff-20515bb2f5f6" />

<img width="1919" height="1023" alt="Screenshot 2026-07-24 111622" src="https://github.com/user-attachments/assets/b0595391-714e-4394-b0c3-512392aebe7a" />

<img width="1919" height="1018" alt="Screenshot 2026-07-24 111700" src="https://github.com/user-attachments/assets/cfc092cd-c4b0-4b10-8ce6-8d0062f2569c" />





## 📌 Notes

- H2 is in-memory (`create-drop`) — data resets on every backend restart. Swap the
  datasource in `application.properties` for Postgres/MySQL for anything persistent.
- The public share page lives at `/s/:token` on the frontend, not the raw API URL —
  it shows the passcode prompt (if any) before triggering the actual download.
