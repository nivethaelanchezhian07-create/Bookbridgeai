# BookBridge AI · Online Library

**BookBridge AI** is an online and Node.js-backed reading library web application with built-in AI reading tools, study aids, and role-based access.

## Features

- **Authentication & Roles**: Split-screen login UI with demo profiles for **Reader** (`janani` / `reader123`) and **Admin** (`nivetha` / `admin123`), JWT/localStorage session persistence, and automatic redirect to the login screen on sign-out.
- **Library & Reader**: Reading dashboard with progress tracking, 68+ curated sample books, personal book imports (text, PDF, Word), favourites, bookmarks, and notes (with Markdown export).
- **AI & Study Tools**: Ask BookBridge, Summaries, Translator, Dictionary, Flashcards, Quiz Quest, focus timer, and read-aloud audio.
- **Admin View**: *Manage Books* view for administrators to add or hide books.

## Project Structure

- `BookBridge-AI.html` — Single-file HTML/CSS/JS application (works standalone or with the Node.js backend).
- `server.js` — Node.js backend server for authentication (`/api/login`, `/api/logout`, `/api/me`) and library data.
- `package.json` — Node.js project manifest (`npm start` runs `node server.js`).
- `books/` & `data/` — Local book assets and data files.
- `react-app/` — React version of the application.
- `netlify.toml` — Netlify deployment configuration.

## Getting Started

### Option 1: Standalone (Live Server / Static)
Open `BookBridge-AI.html` directly in a browser or serve it with a static server (e.g., VS Code Live Server).

### Option 2: With Node.js Backend
```bash
npm start
```
