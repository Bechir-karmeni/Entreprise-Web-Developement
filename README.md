# Daily Tracker - Nutrition

Personalized nutrition planning web application: nutrition targets, meal planning, allergy-aware recommendations, and automatic shopping lists.

> Informational only. Calorie and macro values are estimates. Allergy detection cannot guarantee that a food is safe: users must verify ingredients and labels themselves. This is not a medical device.

## Technologies

| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript, Vite, React Router, Tailwind CSS, Transformers.js (on-device pantry scan) |
| Backend | Java 21, Spring Boot 3.5, Spring Web, Spring Security, Spring Data JPA, Bean Validation, Maven |
| Database | PostgreSQL 16 with Flyway migrations |
| Deployment | Docker, Docker Compose |

## Architecture

    Controller -> Service -> Repository -> PostgreSQL

Controllers accept and return DTOs. JPA entities are never exposed through the API. Business rules live in the backend.

## Requirements

- Java 21 (Temurin)
- Maven 3.9+
- Node.js 22 or 24 (LTS)
- Docker Desktop (for PostgreSQL and the backend container)

## Setup

1. Copy the environment template and fill in your values:

       copy .env.example .env

2. Start the database:

       docker compose up -d postgres

3. Start the backend (from `backend/`):

       mvn spring-boot:run

4. Start the frontend (from `frontend/`):

       npm install
       npm run dev

The frontend runs on http://localhost:5173 and proxies `/api` to the backend on http://localhost:8080.

## Project structure

    backend/    Spring Boot application (Maven)
    frontend/   React + TypeScript application (Vite)
    docker-compose.yml
    .env.example
    REPORT_NOTES.md   Development log for the report and presentation

## Status

Implemented: email sign-up with a confirmation code, login, password reset and Google sign-in; nutrition targets from the profile; food database (seed foods, custom foods, Open Food Facts and USDA lookups, barcode); food, water and weight logging; recipes and online recipes (TheMealDB); a 7-day meal plan generator; shopping list with prices and budget; fridge items; progress, analytics and summary pages; AI coach and analysis (Google Gemini); English and German. Each step is logged in `REPORT_NOTES.md`.

Optional settings: without `GEMINI_API_KEY` the AI features answer "not set up yet"; with `MAIL_MODE=log` the confirmation code is printed in the backend console instead of being emailed.
