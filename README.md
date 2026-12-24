# BookBridge AI · Online Library

**BookBridge AI** is an online and Node.js-backed reading library web application with built-in AI reading tools, study aids, and role-based access.

## Features

- **Authentication & Roles**: Split-screen login UI with demo profiles for **Reader** (`janani` / `reader123`) and **Admin** (`nivetha` / `admin123`), JWT/localStorage session persistence, profile picture upload & display name editing, and automatic redirect to the login screen on sign-out.
- **Browse the Stacks**: Horizontal scrolling category carousel on the homepage with 12 curated categories, layered book cover collages, sorting (`Trending`, `Newest`, `Popular`), and `See All` expansion.
- **Library & Reader**: Reading dashboard with progress tracking, 68+ curated sample books with unique topic-matched cover artwork, personal book imports (text, PDF, Word), favourites, bookmarks, and notes (with Markdown export).
- **RAG Knowledge Chat**: ChatGPT-style interface powered by a 100-question Technology Knowledge Base across 10 topics with graceful out-of-scope handling.
- **AI & Study Tools**: Ask BookBridge, Summaries, Translator, Dictionary, Flashcards, Quiz Quest, focus timer, and read-aloud audio.
- **Showcase Modules**:
  - **Folio Room** (`Folio-Room.html`): Interactive 3D book-orbit hero with spring physics, drag-to-throw, Orbit/Grid morph, search, and My Shelf.
  - **Curved Archive** (`Leon-Vasari-Archive.html`): Single-screen 3D curved VHS archive with halftone kanji, timeline, custom cursor, and ink-bleed detail sheet.
- **Admin View**: *Manage Books* view for administrators to add or hide books.

## Project Structure

- `BookBridge-AI.html` — Single-file HTML/CSS/JS application (works standalone or with the Node.js backend).
- `Folio-Room.html` — Interactive 3D design-book orbit showcase.
- `Leon-Vasari-Archive.html` — Curved 3D VHS archive showcase.
- `server.js` — Node.js backend server for authentication (`/api/login`, `/api/logout`, `/api/me`) and serving pages.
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
