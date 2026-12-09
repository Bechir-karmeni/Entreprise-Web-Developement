# Daily Tracker - Nutrition

Personalized nutrition planning web application: nutrition targets, meal planning, allergy-aware recommendations, and automatic shopping lists.

> Informational only. Calorie and macro values are estimates. Allergy detection cannot guarantee that a food is safe: users must verify ingredients and labels themselves. This is not a medical device.

## Technologies

| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript, Vite, React Router, Tailwind CSS, Newsreader and IBM Plex fonts (self-hosted) |
| Backend | Java 21, Spring Boot 3.5, Spring Web, Spring Security, Spring Data JPA, Bean Validation, Maven |
| Database | PostgreSQL 16 with Flyway migrations |
| Deployment | Docker, Docker Compose |

## Architecture

    Controller -> Service -> Repository -> PostgreSQL

Controllers accept and return DTOs. JPA entities are never exposed through the API. Business rules live in the backend.

The browser only talks to this backend. Every outside service (Google sign-in, Open Food Facts, USDA, TheMealDB, Gemini) is called from the server. The session lives in two httpOnly cookies (`nd_access`, `nd_refresh`), and the frontend keeps nothing in localStorage or sessionStorage: language, the lunch-tip dismissal and recent barcode scans are saved per user in the database. Requests that change data must carry the `X-Requested-With: NutriDay` header (CSRF protection for cookie sessions).

## Requirements

- Java 21 (Temurin)
- Maven 3.9+
- Node.js 22 or 24 (LTS)
- Docker Desktop (for PostgreSQL and the backend container)

## Setup

### Quick start on Windows (double-click)

1. Install Java 21, Maven 3.9+, Node.js 22 or 24 and Docker Desktop. Open Docker Desktop.
2. Double-click `start-backend.cmd` in the project folder. The first time, it creates `.env` with local settings (random secrets, `MAIL_MODE=log`), starts PostgreSQL in Docker and runs the backend on http://localhost:8080. Keep the window open.
3. Double-click `start-frontend.cmd`. Keep this window open too.
4. Open http://localhost:5173. When you sign up, the 6-digit code appears in the backend window.
5. The sign-up code: double-click `show-code.cmd` (development mode prints codes instead of emailing them).
6. Something wrong? Double-click `check-setup.cmd` and send its output: it shows the code version, Docker, port 8080, the backend answer, the .env settings (without secrets) and the last backend log lines.

### Manual setup (any system)

1. Copy the environment template and fill in your values:

       copy .env.example .env

2. Start the database:

       docker compose up -d postgres

3. Start the backend (from `backend/`). It reads `../.env` by itself; real environment variables take priority:

       mvn spring-boot:run

4. Start the frontend (from `frontend/`):

       npm install
       npm run dev

The frontend runs on http://localhost:5173 and proxies `/api` to the backend on http://localhost:8080.

Everything in Docker instead: `docker compose up -d --build` starts PostgreSQL and the backend; then run the frontend as in step 4.

## Hosting (Render)

The root `Dockerfile` builds the website and bundles it into the Spring Boot server, so the whole app runs as one service on one address (login cookies stay same-site). `render.yaml` describes the database and the service.

1. On render.com, sign in with GitHub and allow access to this repository.
2. New → Blueprint → choose this repository (branch `main`) → Apply.
3. Fill in the secrets it asks for: `GEMINI_API_KEY`, `MAIL_MODE` (`brevo` on Render, because the free plan blocks SMTP), `MAIL_FROM` (a sender address verified in Brevo), `BREVO_API_KEY`, optional `FOOD_API_KEY`. `MAIL_USERNAME` and `MAIL_PASSWORD` can stay empty with Brevo.
4. When the deploy is green, open the `https://nutriday-....onrender.com` address shown on the service.

Free-plan limits: the service sleeps after 15 minutes without visitors (the first visit then takes about a minute), and the free database is deleted after 30 days unless upgraded.

## Project structure

    backend/    Spring Boot application (Maven)
    frontend/   React + TypeScript application (Vite)
    docker-compose.yml
    .env.example
    REPORT_NOTES.md   Development log for the report and presentation

## Status

Implemented: email sign-up with a confirmation code, login, password reset and Google sign-in; nutrition targets from the profile; food database (seed foods, custom foods, Open Food Facts and USDA lookups, barcode); food, water and weight logging; recipes and online recipes (TheMealDB); a 7-day meal plan generator; shopping list with prices and budget; fridge with expiry dates, a 30-day waste score and recipes that use soon-to-expire items first; progress, analytics and summary pages; AI coach and analysis (Google Gemini); English and German. Each step is logged in `REPORT_NOTES.md`.

Optional settings:

- Without `GEMINI_API_KEY` the AI features (coach, plate photo, pantry scan) answer "not set up yet".
- With `MAIL_MODE=log` the confirmation code is printed in the backend console instead of being emailed.
- Google sign-in appears only when `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set. In the Google Cloud console, add `http://localhost:5173/api/auth/google/callback` as an authorised redirect URI (or set `GOOGLE_REDIRECT_URI`).
- Set `COOKIE_SECURE=true` when the app is served over HTTPS.

The layout works from 375 px (phone, with a bottom tab bar and a menu drawer) through 768 px (icon rail) to 1280 px and wider (full sidebar).
