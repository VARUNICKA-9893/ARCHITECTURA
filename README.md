# ARCHITECTURA — Architecture Beyond Boundaries

> *Discover Spaces. Understand Design. Shape Tomorrow.*

An editorial, full-stack architectural discovery, learning, and community platform built with **Node.js (v24 built-in HTTP + `node:sqlite` + `node:crypto`)** on the backend and semantic HTML, modular CSS, interactive SVG technical diagrams, and vanilla JavaScript on the frontend — **zero external npm dependencies required**.

## Features (All Backed by SQLite & REST API)
- **Editorial Hero & Design System** — Obsidian Black (`#111315`), Architectural White (`#F5F4F0`), Concrete Grey (`#A7A7A2`), Warm Sand (`#D8C6A5`), Muted Terracotta (`#B66D50`), and Deep Olive (`#555C49`) with alternating dark/light rhythm.
- **12 Architectural Styles** — Interactive discovery grid & deep-dive modal (history, philosophy, characteristics, architects, iconic examples).
- **Architecture Learning Academy** — 6 modules & 37 structured lessons with real enrollment and lesson progress persistence.
- **10 Iconic Masterpieces** — Full detail view with architect, location, year, style, concept, structural notes, materials, facts, and save-to-favorites.
- **Architectural Design Studio** — Curated inspiration workspace across 7 design disciplines.
- **Architecture Around the World** — Interactive clickable SVG world map exploring 6 regions & landmarks.
- **Architectural Diagrams & Visual Learning** — 9 crisp technical SVG diagrams (section, floor plan, structural systems, geometry, natural light, ventilation, passive cooling, orientation, sustainability).
- **Material Exploration Lab** — 8 interactive building materials with properties, applications, pros/cons, and examples.
- **Architectural Innovation & Future** — Dark editorial future lab covering 9 emerging frontiers.
- **Community Project Showcase** — Real authenticated project uploads (with image upload to `uploads/`), likes, comments, favorites, and deletion.
- **Knowledge Hub & Journal** — Architecture magazine layout with real Admin CMS publish/delete.
- **Quizzes & Challenges** — Server-graded quiz engine with score history and earned badges.
- **Full Auth, Personal Dashboard & Admin CMS** — `scrypt` password hashing, HTTP-only session cookies, profile management, saved library, learning progress, newsletter & contact persistence, and role-gated Admin Dashboard.

## Run Locally
```bash
cd architectura
npm start
```
Then open `http://localhost:3000`.

### Demo Accounts (Seeded Automatically)
- **Member:** `maya@architectura.org` / `Studio2026!`
- **Admin:** `admin@architectura.org` / `Admin2026!`

## Deploy Free on Render
1. Push this folder to a GitHub repository.
2. On [render.com](https://render.com/), choose **New → Web Service** (or Blueprint using `render.yaml`).
3. Set Start Command to `node server.js` and deploy.
4. For persistent SQLite storage across restarts in production, attach a Render Disk mounted at `/opt/render/project/src/data` and set `DB_PATH` accordingly (or swap `db.js` to PostgreSQL).
