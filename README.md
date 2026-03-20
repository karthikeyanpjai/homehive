# 🐝 HomeHive — Family Management Platform

A full-stack, production-ready family organizer: tasks, grocery, budget, events, chat, gallery, meal planning, health tracking, and more.

---

## Project Structure

```
homehive/
├── frontend/          # React 18 + Vite + Tailwind CSS
├── backend/           # Node.js + Express + Prisma + PostgreSQL
├── .gitignore
├── README.md
└── .env.example
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, React Router v6 |
| Styling | Tailwind CSS, custom design tokens |
| State | Zustand + TanStack React Query |
| Real-time | Socket.io client |
| Backend | Node.js 18+, Express 4 |
| Database | PostgreSQL 16 via Prisma ORM |
| Cache | Redis 7 |
| Auth | JWT (access + refresh tokens) |
| Push | Firebase Cloud Messaging |
| Email | Nodemailer + SendGrid |
| SMS | Twilio |
| Storage | Cloudinary |
| Jobs | node-cron |

---

## Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL 16
- Redis 7
- (Optional) Docker + Docker Compose

### 1. Clone
```bash
git clone https://github.com/your-org/homehive.git
cd homehive
```

### 2. Backend setup
```bash
cd backend
cp .env.example .env          # fill in your values
npm install
npx prisma migrate dev --name init
npx prisma generate
npm run db:seed               # loads Johnson family sample data
npm run dev                   # starts on http://localhost:4000
```

### 3. Frontend setup
```bash
cd frontend
cp .env.example .env          # set VITE_API_URL=http://localhost:4000/api/v1
npm install
npm run dev                   # starts on http://localhost:5173
```

### 4. Using Docker (easiest)
```bash
# From root
docker-compose up             # spins up API + Postgres + Redis + Frontend
```

---

## Default credentials (after seed)
```
dad@johnson.com   / homehive123  (Admin)
mom@johnson.com   / homehive123  (Parent)
emma@johnson.com  / homehive123  (Teen)
jake@johnson.com  / homehive123  (Child)

Family invite code: HIVE-JOHNSON
```

---

## Available Scripts

### Backend
| Command | Description |
|---|---|
| `npm run dev` | Start dev server with nodemon |
| `npm start` | Start production server |
| `npm run db:migrate` | Run Prisma migrations |
| `npm run db:seed` | Seed sample data |
| `npm run db:studio` | Open Prisma Studio |
| `npm test` | Run Jest test suite |

### Frontend
| Command | Description |
|---|---|
| `npm run dev` | Start Vite dev server |
| `npm run build` | Build for production |
| `npm run preview` | Preview production build |
| `npm run lint` | Run ESLint |

---

## Environment Variables

See `/backend/.env.example` and `/frontend/.env.example` for all required variables.

---

## Deployment

### Backend → Railway
```bash
railway login && railway init && railway up
```

### Frontend → Vercel
```bash
vercel --cwd frontend
```

---

## Git Workflow

```bash
# Feature branch
git checkout -b feature/your-feature

# Commit
git add .
git commit -m "feat: add your feature"

# PR → main
git push origin feature/your-feature
```

Commit convention: `feat:` `fix:` `chore:` `docs:` `refactor:` `test:`

---

## License
MIT © HomeHive Team
