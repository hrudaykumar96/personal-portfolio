# Personal Portfolio (Next.js + TypeScript + MongoDB)

A responsive personal portfolio built with **Next.js (App Router)**, **React**, **TypeScript**, **Tailwind CSS v4**, and **MongoDB**, featuring an admin dashboard, a Gmail-powered contact form, and a floating AI portfolio assistant powered by **Google Gemini**.

## Features

- **Home (`/`)** — Hero profile with animated typewriter roles, headline, contact pills, resume download, social links, and particle background.
- **About (`/about`)** — Profile card (including email, phone, location, gender, and social links) with tabbed **Qualification**, **Experience**, **Skills**, and **Certification** sections.
- **Contact (`/contact`)** — Responsive contact form that sends emails via Gmail SMTP (`nodemailer`).
- **AI Portfolio Assistant** — Floating bottom-right chatbot widget on public pages (hidden on `/login` and `/admin`):
  - Answers strictly from live MongoDB portfolio JSON (including `gender`, qualifications, experience, skills, certifications, etc.).
  - Calculates total experience and per-company duration up to today's date.
  - States only the end/last year when asked for qualification passed-out/relieving year.
  - Keeps replies short, simple, and polite; redirects missing info, freelance inquiries, and unknown questions to `/contact`.
  - Protects privacy: hides contact details unless explicitly requested, and hides location unless specifically asked.
  - Clears all chat history when closed.
- **Admin Dashboard (`/admin`)** — Protected by JWT cookie authentication (`/login`) to manage profile details (including gender), social links, qualifications, experience, skills, and certifications.
- **Theme & Routing** — Light/dark mode toggle and automatic redirect of unknown URLs (404) to `/`.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Update `.env` with your configuration:
   ```env
   # MongoDB
   MONGODB_URI=mongodb://127.0.0.1:27017/portfolio
   MONGODB_DB=portfolio

   # Admin Auth
   JWT_SECRET=your-long-random-secret-key

   # Contact Form (Gmail SMTP)
   GMAIL_USER=yourname@gmail.com
   GMAIL_APP_PASSWORD=your16charapppassword
   CONTACT_RECEIVER_EMAIL=

   # AI Chatbot (Google Gemini)
   GEMINI_API_KEY=your-gemini-api-key
   GEMINI_MODEL=your-gemini-model
   ```
   - Use a 16-character Google **App Password** (spaces can be removed) for `GMAIL_APP_PASSWORD`.
   - If `CONTACT_RECEIVER_EMAIL` is left empty, contact form emails are sent to `GMAIL_USER`.
   - Never commit `.env` to version control.

3. Ensure your admin user document exists in the `admins` collection in MongoDB (no user-creation or password-modification routes are exposed by the app):
   ```json
   {
     "email": "you@example.com",
     "password": "<bcrypt-hash-or-plain-password>"
   }
   ```

4. Run the development server:
   ```bash
   npm run dev
   ```

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Build for production |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint |

## Routes

### Pages
| Path | Description |
| --- | --- |
| `/` | Home page |
| `/about` | About page (Qualifications, Experience, Skills, Certifications) |
| `/contact` | Contact form page |
| `/login` | Admin login page |
| `/admin` | Protected admin dashboard |
| `*` (404) | Redirects to `/` |

### API Endpoints
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/portfolio` | Fetch portfolio data from MongoDB |
| `PUT` | `/api/portfolio` | Update portfolio data (admin auth required) |
| `POST` | `/api/contact` | Validate and send contact form email via Gmail |
| `POST` | `/api/chat` | Send chat history + live portfolio JSON to Gemini |
| `POST` | `/api/auth/login` | Admin login (sets `httpOnly` JWT cookie) |
| `POST` | `/api/auth/logout` | Admin logout (clears session cookie) |
| `GET` | `/api/auth/me` | Check current admin authentication status |
