<div align="center">

<img src="https://img.shields.io/badge/Lesedi-School%20Management%20System-0F1320?style=for-the-badge&labelColor=C8A96A&color=0F1320" alt="Lesedi SMS" />

<br/>
<br/>

> *"Mahlasedi" — rays of light · "Lesedi" — light, wisdom*

**A production-grade School Management System built for Mahlasedi Senior Secondary School, Polokwane, Limpopo.**  
Connecting parents, teachers, and administrators through one secure, considered platform.

<br/>

![React](https://img.shields.io/badge/React_18-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS_3-06B6D4?style=flat-square&logo=tailwind-css&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js_20+-339933?style=flat-square&logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=flat-square&logo=express&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL_8-4479A1?style=flat-square&logo=mysql&logoColor=white)
![Sequelize](https://img.shields.io/badge/Sequelize-52B0E7?style=flat-square&logo=sequelize&logoColor=white)

![JWT](https://img.shields.io/badge/JWT_Auth-000000?style=flat-square&logo=jsonwebtokens&logoColor=white)
![PDFKit](https://img.shields.io/badge/PDFKit-Receipts-C8A96A?style=flat-square)
![Gemini](https://img.shields.io/badge/Gemini_AI-Chatbot-4285F4?style=flat-square&logo=google&logoColor=white)
![POPIA](https://img.shields.io/badge/POPIA-Compliant-2E7D32?style=flat-square)
![License](https://img.shields.io/badge/License-Academic-FAF7F0?style=flat-square&labelColor=0F1320)

</div>

---

## 📦 Repository Structure

```
sms-app/
├── client/   React 18 + Vite + Tailwind 3 (mobile-first parent portal, desktop teacher/admin)
├── server/   Node.js + Express + Sequelize (REST API)
└── db/       MySQL schema (DDL)
```

---

## ✨ Highlights

| Feature | Detail |
|---|---|
| 🔐 **JWT Auth** | 15-min access tokens + 7-day rotating refresh tokens via httpOnly cookies |
| 👥 **Role-Based Access** | Parent · Teacher · Admin (incl. class teachers, principal) |
| 📚 **NSC Curriculum** | Gr 8–9 (9 compulsory) + Gr 10–12 (4 compulsory + 3 electives, FET validation) |
| 👨‍👩‍👧 **Multi-Child Parents** | Full support for multiple learners per parent account |
| 💳 **Mock Payment Gateway** | Branded PDF receipts via PDFKit |
| 🤖 **AI Assistant** | "Ask Lesedi" — Gemini-powered chatbot with curated school knowledge |
| 🛡️ **POPIA Compliant** | Audit logging, role-scoped data access, secure file uploads |
| 🎨 **Design System** | Refined Institutional Modernism — ink navy + parchment + gold |
| 🌙 **Light / Dark Mode** | Persistent theme + per-platform meta-color |
| 📱 **Mobile-First Portal** | Bottom tab bar, drag-and-drop upload + camera capture |
| 🔗 **Real External Links** | DBE · Umalusi · SACE · POPIA · Childline · SADAG · full social media |

---

## 🚀 Getting Started

### Prerequisites

![Node](https://img.shields.io/badge/Node.js-20+-339933?style=flat-square&logo=node.js&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8+-4479A1?style=flat-square&logo=mysql&logoColor=white)

### 1 · Clone & Install

```bash
# Backend
cd server && npm install

# Frontend
cd ../client && npm install
```

### 2 · Database

```sql
CREATE DATABASE lesedi_sms CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'lesedi'@'localhost' IDENTIFIED BY 'lesedi_dev';
GRANT ALL ON lesedi_sms.* TO 'lesedi'@'localhost';
FLUSH PRIVILEGES;
```

Optionally apply the raw DDL (Sequelize will sync schema automatically):

```bash
mysql -u lesedi -p lesedi_sms < db/schema.sql
```

### 3 · Server Environment

```bash
cd server
cp .env.example .env
# Edit .env with your values
```

| Variable | Default | Notes |
|---|---|---|
| `PORT` | `4000` | Backend port |
| `DB_HOST` / `DB_USER` / `DB_PASSWORD` / `DB_NAME` | — | MySQL connection |
| `JWT_SECRET` | — | ⚠️ **Required** — long random string |
| `JWT_REFRESH_SECRET` | — | ⚠️ **Required** — long random string |
| `AUTO_SYNC` | `false` | Set `true` to auto-sync Sequelize models on boot |
| `GEMINI_API_KEY` | — | Optional — falls back to hard-coded FAQ |
| `SMTP_HOST/PORT/USER/PASS` | — | Optional — emails log to console if unset |
| `PAYMENT_SUCCESS_RATE` | `0.92` | Mock gateway success rate (0–1) |
| `UPLOAD_DIR` | `uploads` | Uploaded documents destination |

### 4 · Seed the Database

```bash
cd server
npm run db:reset    # ⚠️  WIPES the DB and re-creates the schema
npm run db:seed     # Seeds ~50 learners, ~14 teachers, marks, meetings, trips, payments
# Or both at once:
npm run db:fresh
```

### 5 · Run

```bash
# Terminal 1 — backend
cd server && npm run dev      # → http://localhost:4000

# Terminal 2 — frontend
cd client && npm run dev      # → http://localhost:5173
```

Then open **http://localhost:5173** 🎉

---

## 🔑 Demo Accounts

> All accounts use password **`Password@123`**

| Role | Email |
|---|---|
| 👨‍👩‍👧 Parent *(2 children: Tshepo Gr10 sci · Naledi Gr8)* | `parent@demo.za` |
| 🛠️ Admin | `admin@mahlasedi.school.za` |
| 🏫 Principal *(admin role)* | `principal@mahlasedi.school.za` |
| 📐 Teacher *(Mathematics · Physical Sciences)* | `tmahlangu@mahlasedi.school.za` |
| 📖 Teacher *(English Home Language)* | `skhoza@mahlasedi.school.za` |

---

## 🛠️ Available Scripts

### `server/`

| Script | Action |
|---|---|
| `npm run dev` | Boot Express in watch mode (`--watch`) |
| `npm start` | Boot in production mode |
| `npm run db:reset` | `sequelize.sync({ force: true })` — **drops everything** |
| `npm run db:seed` | Insert seed data (idempotent) |
| `npm run db:fresh` | reset + seed |

### `client/`

| Script | Action |
|---|---|
| `npm run dev` | Vite dev server with HMR |
| `npm run build` | Production build → `client/dist/` |
| `npm run preview` | Preview built output on port 5173 |

---

## 🏗️ Architecture

```
┌──────────────────────┐     ┌────────────────────────┐
│  React (Vite)        │     │  Node.js / Express     │
│  · parent (mobile)   │ ◄──►│  · JWT + refresh       │
│  · teacher (desktop) │     │  · Sequelize ORM       │
│  · admin (desktop)   │     │  · PDFKit receipts     │
│  · light/dark theme  │     │  · Multer uploads      │
│  · Recharts          │     │  · Gemini chatbot      │
└──────────────────────┘     └───────────┬────────────┘
                                         │
                                  ┌──────▼──────┐
                                  │   MySQL 8   │
                                  └─────────────┘
```

<details>
<summary><strong>📂 Full Folder Layout</strong></summary>

```
client/src/
  ├── App.jsx                ← all routes
  ├── components/
  │   ├── ui/                ← Button, Input, Card, Modal, DataTable, Wizard, FileUpload
  │   ├── layout/            ← ParentLayout, TeacherLayout, AdminLayout, LegalLayout
  │   └── shared/            ← Logo, AppFooter, NotificationBell, Chatbot, ThemeToggle
  ├── contexts/              ← AuthContext, ThemeContext
  ├── lib/
  │   ├── api.js             ← axios + token refresh
  │   ├── links.js           ← centralized external URLs (school + gov + social)
  │   ├── saIdValidator.js
  │   └── utils.js
  └── pages/
      ├── auth/              ← LoginPage, RegisterPage
      ├── parent/            ← Dashboard, Applications, Progress, Payments, Meetings, Trips
      ├── teacher/           ← Dashboard, Learners, Marks, Meetings, Trips, Reports
      ├── admin/             ← Dashboard, Applications, Learners, Users, Trips, Payments, Reports
      └── legal/             ← About, PrivacyPolicy, TermsConditions, Disclaimer

server/src/
  ├── index.js               ← Express boot + middleware
  ├── config/                ← db.js, curriculum.js (NSC subject definitions)
  ├── models/                ← Sequelize models + associations
  ├── controllers/           ← One file per resource
  ├── routes/                ← One file per resource
  ├── middleware/            ← auth, upload (multer), errors
  ├── services/              ← emailService, paymentService
  ├── utils/                 ← saIdValidator, saIdGenerator, helpers
  └── scripts/               ← seed.js, resetDb.js, runSeed.js
```

</details>

---

## 🎨 Design System

| Token | Value | Usage |
|---|---|---|
| **Ink** (primary) | `#0F1320` → `#475067` | Body text, headers, primary buttons |
| **Parchment** (paper) | `#FAF7F0` → `#E8E1D2` | Backgrounds, cards |
| **Gold** (accent) | `#C8A96A` | CTAs, accents, focus rings |
| **Semantic** | success / warning / danger | Status badges, validation |

**Typography**

| Font | Role |
|---|---|
| `DM Serif Display` | Headers, key numbers |
| `DM Sans` | Body text |
| `JetBrains Mono` | Codes, IDs, monetary values |

---

## 🙏 Acknowledgements

[![DBE](https://img.shields.io/badge/DBE-education.gov.za-006837?style=flat-square)](https://www.education.gov.za)
[![Limpopo DOE](https://img.shields.io/badge/Limpopo_DOE-education.limpopo.gov.za-006837?style=flat-square)](https://www.education.limpopo.gov.za)
[![Umalusi](https://img.shields.io/badge/Umalusi-umalusi.org.za-003087?style=flat-square)](https://www.umalusi.org.za)
[![SACE](https://img.shields.io/badge/SACE-sace.org.za-C8A96A?style=flat-square)](https://www.sace.org.za)
[![POPIA](https://img.shields.io/badge/POPIA-inforegulator.org.za-2E7D32?style=flat-square)](https://www.inforegulator.org.za)

Built with

![React](https://img.shields.io/badge/-React-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![Express](https://img.shields.io/badge/-Express-000?style=flat-square&logo=express)
![Sequelize](https://img.shields.io/badge/-Sequelize-52B0E7?style=flat-square&logo=sequelize&logoColor=white)
![MySQL](https://img.shields.io/badge/-MySQL-4479A1?style=flat-square&logo=mysql&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/-Tailwind-06B6D4?style=flat-square&logo=tailwind-css&logoColor=white)
![Recharts](https://img.shields.io/badge/-Recharts-FF6384?style=flat-square)
![lucide](https://img.shields.io/badge/-lucide--react-0F1320?style=flat-square)
![PDFKit](https://img.shields.io/badge/-PDFKit-C8A96A?style=flat-square)

---

## 📄 License

![License](https://img.shields.io/badge/License-Academic%20%7C%20Educational%20Use%20Only-0F1320?style=flat-square&labelColor=C8A96A)

Code authored by **Interface Innovators** — used for educational purposes only at time of submission.

| # | Name | Student No. |
|---|---|---|
| 1 | PJ Manamela | 221992059 |

---

<div align="center">

Made with ☀️ in **Limpopo, South Africa** by **Interface Innovators**

</div>