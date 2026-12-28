# Daily Tracker - Nutrition: Development log

Each step records: what was done, the problem and fix (if any), the reason, and the verification.

## Step 1-7: Requirements and environment (see the PDF setup log)
- Specification and design analysed; stack chosen (see the setup log PDF).
- Java 21, Maven 3.9.11, Node.js 24, Git, Docker verified on Windows 11.

## Step 8: Project foundation
What: created the project skeleton: backend (Spring Boot 3.5, Maven), frontend (Vite, React 18, TypeScript), docker-compose.yml with PostgreSQL 16, .env.example, .gitignore, README.
Why: a fixed structure and a single `docker compose` setup let any developer or examiner run the project. Secrets come from environment variables, as the specification requires.
Verification: pending (run `mvn -q compile` in backend/, `npm install && npm run build` in frontend/, and `docker compose up -d postgres`).
Presentation slide idea: "One repository, one command to start the database".

## Step 9: Backend starts and connects to PostgreSQL
What: started PostgreSQL 16 in Docker (docker compose up -d postgres), loaded the .env values into the PowerShell session, and ran the backend with mvn spring-boot:run.
Result: Spring Boot 3.5.6 started on Java 21.0.12 in 6 seconds. HikariCP connected to PostgreSQL 16.15. Flyway created its history table (flyway_schema_history). Hibernate 6.6.29 started with ddl-auto=validate. Tomcat started on port 8080.
Problems and fixes:
- Docker engine not running (error on the named pipe dockerDesktopLinuxEngine). Fix: started Docker Desktop, waited for the engine, then ran docker info to confirm.
- PostgreSQL was not installed locally. This is not needed: the database runs in a container from the postgres:16 image.
Warnings that will be resolved in later steps:
- Flyway: "No migrations found". Expected until the first migration (V1) is added with the user tables.
- Spring Security printed a generated development password. This is replaced when the JWT authentication is implemented. The password is only for local development and must not be shared.
- Zero JPA repositories found. Expected until entities are added.
Why: confirms that configuration (environment variables, datasource, Flyway, JPA) works before any feature code depends on it. Secrets come from the environment, not from source files.
Verification: backend log shows "Started NutritionApplication" and PostgreSQL 16.15 connection. Frontend check (npm run dev, http://localhost:5173) still pending.
Presentation slide idea: "One command starts the database; the backend connects automatically".

## Step 10: Frontend starts
What: installed frontend dependencies (npm install), built the production bundle (npm run build), and started the Vite development server (npm run dev) in a second PowerShell window while the backend ran in the first.
Result: the build succeeded (34 modules, 159 kB JavaScript, gzip 52 kB). The development server runs on http://localhost:5173 and shows the placeholder page.
Notes for the report:
- npm install reported 5 vulnerabilities (1 moderate, 4 high). Decision: no automatic fix with --force, because it can break packages. The vulnerabilities will be reviewed and documented before the final submission.
- The esbuild install-script warning is expected for Vite 5 and is harmless.
Why: confirms that the frontend toolchain (TypeScript compilation, Vite bundling, React rendering) works before features are added.
Verification: npm run build succeeded; the page loads at http://localhost:5173.
Presentation slide idea: "Two commands start the whole application: the backend on 8080 and the frontend on 5173".

## Step 11: User authentication (backend)
What: added the first Flyway migration (V1, table users with a unique lowercase email and a BCrypt password hash), the User entity and repository, DTOs with Bean Validation, JWT access and refresh tokens (jjwt 0.12.6), Spring Security configured as stateless with /api/auth/** public, a global exception handler returning one consistent error format, and GET /api/users/me as a protected test route.
Why:
- BCrypt (strength 12) hashes passwords; plaintext is never stored, as the specification requires.
- Short-lived access tokens (15 min) limit damage if a token is stolen; refresh tokens (14 days) keep users signed in. Separate secrets and a "type" claim stop a refresh token from being used as an access token.
- The login error is the same for an unknown email and a wrong password, so the API does not reveal which accounts exist.
- Logout is stateless for now: the client deletes its tokens. Server-side revocation is future work and must be stated in the report.
Decisions: jjwt was chosen over the Spring Security resource-server library for simpler, explainable token code.
Problems and fixes:
- The first start after the change failed: the new terminal did not have the .env values loaded, so the database URL was empty. Fix: load .env into the session before starting.
- Port 8080 was still held by the previous backend process. Fix: stopped that process (Stop-Process) and restarted.
Verification:
- mvn test: 12 tests run, 0 failures (JwtServiceTest and AuthServiceTest).
- Flyway applied migration 1 "create users" on PostgreSQL 16.15.
- Live API test: POST /api/auth/register returned the new user; GET /api/users/me with the access token returned the same user; the same request without a token returned 401.
Login was tested afterwards: correct password returned the user; wrong password returned 401.
Not yet tested: refresh-token exchange (POST /api/auth/refresh) and the duplicate-email response (409).
Presentation slide idea: "A password is never stored in plain text; a protected endpoint returns 401 without a valid token".

## Step 12: User authentication (frontend)
What: added the sign-up page (first name, last name, email, password, confirm password), the login page, a session that is restored after a page reload, a refresh-token exchange when the access token has expired, a protected dashboard route that redirects guests to the login page, and a logout button. Tailwind CSS 3.4.17 was installed as the specification requires; it was used by the placeholder but had never been installed. Vitest was added for the validation tests.
Why:
- Client-side validation gives fast feedback. It mirrors the backend rules (8 to 72 characters, at least one letter and one digit, valid email, matching passwords). The backend still validates everything, because client checks can be bypassed.
- The access token is short-lived (15 minutes). When it expires, the stored refresh token is used once to get a new pair, so the user stays signed in for up to 14 days without typing the password again.
- Route guards are a usability feature, not a security boundary. The backend is the real protection: it returns 401 for protected endpoints without a valid token.
- Guests who open /login while signed in are sent to the dashboard, so the login page cannot be used by mistake when a session already exists.
Decisions:
- Tokens are stored in localStorage. This keeps the user signed in after a reload. Trade-off for the report: localStorage can be read by any script running on the page, so a cross-site scripting (XSS) bug would expose the tokens. The safer alternative is httpOnly cookies, which needs backend cookie handling and CSRF protection. It is documented as a known limitation.
- The backend error message for a taken email is shown on the email field. Per-field backend errors are shown next to their inputs.
- Tailwind CSS v3 was chosen because its PostCSS setup is stable with Vite 5.
Problems and fixes:
- The placeholder page used Tailwind class names, but Tailwind was not installed, so the styles were not applied. Fix: installed Tailwind, PostCSS and Autoprefixer, and added the config files.
- The TypeScript check needed an explicit ChangeEvent import instead of the global React namespace. Fix: imported the type.
Verification:
- In a clean copy of the project: npm install, npm run build (TypeScript and Vite) and npx vitest run passed. Build: 46 modules, JavaScript 174 kB (gzip 57 kB). Tests: 10 of 10 passed (password rules, email rules, registration and login form validation).
- Not yet verified in a browser on your computer. Manual test to do: sign up, reload the page (still signed in), log out, log in again, try a wrong password.
Commands to run in PowerShell (folder quoted because of the spaces):
  cd "C:\Users\Bechir\Desktop\Entreprise Web Development\frontend"
  npm install
  npm run build
  npm test
  npm run dev
Presentation slide idea: "The sign-up form checks the input in the browser, and the server checks it again. A stored session survives a page reload."

### Step 12 addendum: pages rebuilt to match the design mockups
What: the login and sign-up pages were rebuilt to follow the two design mockups: two-column layout, a green information panel, password strength bars with show/hide toggles, a "passwords match" check, a required terms checkbox, and Google and Apple buttons.
Why: the specification and the design mockup define the screens. Matching them lets the report show design-to-code traceability.
Decisions and limits:
- Google and Apple sign-in are shown but not functional: the backend has no OAuth. Clicking them shows a notice.
- "Forgot password?" and "Remember this device for 30 days" are shown but do nothing: no backend support yet.
- The mockup contains marketing text (user counts, a testimonial with a named person, "HIPAA" and "biometric" wording). It was kept for visual fidelity, but it is placeholder content, not verified claims. It must be replaced or labelled as placeholder before the presentation.
- The terms checkbox is checked only in the browser; the backend does not store consent yet.
Verification: npm run build passed (50 modules, JavaScript 192 kB, gzip 61 kB); npx vitest run passed 14 of 14 tests (added password strength and terms checks). Visual comparison with the mockups is still to be done in the browser.

## Step 13: Nutrition target calculation (backend, part 1)
What: added a standalone calculator that computes daily targets from a body profile: BMR (Mifflin-St Jeor), TDEE (activity factor), calorie target (goal adjustment), protein, fat, carbohydrates, fiber and water. All constants are in one settings object (NutritionSettings), not hard-coded in the formulas.
Why:
- The specification requires a documented, configurable method. Keeping the formulas in one class with no Spring dependency makes them easy to explain in the report and to test.
- Mifflin-St Jeor is a widely used BMR equation. Activity factors (1.2 to 1.9) are the standard multipliers for TDEE.
- Protein is set per kg of body weight, because it is the value most often used for muscle maintenance and growth.
- Fat is a share of calories (25 %). Carbohydrates are the remaining calories, so the three macros always add up to the calorie target.
- A minimum calorie value (1200 kcal) stops very low targets. The result shows when it was applied (minimumCaloriesApplied), so the user can see it.
Decisions:
- Targets are estimates for healthy adults, not medical advice. The app states this on the dashboard in a later step.
- Input limits (height 100 to 250 cm, weight 30 to 300 kg, age 13 to 120) reject impossible values before calculating.
Verification:
- Three worked cases were checked by hand and by a standalone program in the development environment: 19 of 19 checks passed (including the calorie floor and the input rejection).
- Four JUnit tests were added to the project (NutritionTargetCalculatorTest). They are not yet run on your computer; run mvn test to confirm (expected: 16 tests, 0 failures).
Not yet done (next part of Step 13): saving the profile (Flyway migration V2, entity, repository), the REST endpoints (GET/PUT /api/profile, GET /api/profile/targets) and the Spring configuration of the settings through application.yml.
Presentation slide idea: "The calorie target comes from a documented formula, and every constant can be changed in one place."

### Step 13 part 2: profile storage and target endpoints (backend)
What: added the user profile (table user_profiles, Flyway V2) with the body and goal data, and the endpoints GET /api/profile, PUT /api/profile (create or update) and GET /api/profile/targets (calculated daily targets). A 404 response is returned when no profile exists yet.
Why:
- The calculation needs stored body data, so the profile is saved once and used for every target calculation.
- The database checks (CHECK constraints) repeat the input limits, so invalid data is rejected even if the API check is bypassed.
- Targets are calculated on each request rather than stored, so changing the settings updates every user's targets. The stored values are the inputs only.
- The Clock is injected, so age tests do not depend on today's date.
Decisions:
- One profile per user, with the user id as the primary key.
- Settings are still in code (NutritionConfig). Moving them to application.yml is left for later.
Problems and fixes: none so far. The Spring code could not be compiled in the development sandbox (Maven Central is not reachable there), so it is verified only by the user's own mvn test.
Verification:
- mvn test: 19 tests run, 0 failures (includes 4 calculator tests and 3 profile service tests).
- Flyway applied migration 2 "create user profiles" on PostgreSQL 16.15; Hibernate schema validation passed.
- Live API test: PUT /api/profile saved the profile; GET /api/profile/targets returned 2759 kcal, 128 g protein, 389 g carbs, 77 g fat, 39 g fiber and 2.8 L water, matching the hand calculation.
- Problems found during testing: an older backend process still held port 8080 (stopped it); a login with placeholder text returned 400 (validation of the email).
Presentation slide idea: "The user enters body data once; the server calculates the daily targets from it."

## Step 14: Language support and dashboard (frontend)
What: added English and German translations with a language switch (EN / DE) in the header. The choice is saved in the browser; the first visit uses the browser language. Built the dashboard with the sidebar, the daily targets from the backend (calories, protein, carbohydrates, fat, fiber, water) and a notice when no profile exists yet. Added automatic token refresh for protected requests, so a 15-minute access token does not log the user out in the middle of a session.
Why:
- The designs are in English and German, and the report is in English. Both languages are kept in dictionaries that TypeScript checks: a missing German key is a compile error.
- Reusing the saved refresh token during normal use prevents unexpected logouts after the short access token expires.
- The dashboard is the first screen after login and shows the output of the calculation from Step 13.
Decisions:
- Translation is a typed dictionary, not a library, to keep the dependencies small and the code easy to explain.
- Only the dashboard is built. The other navigation items are shown as "Soon" until their step is built.
- The layout follows the thumbnail of the design. It must be compared with the full-size design when available.
Verification: npm run build passed (58 modules, JavaScript 200 kB, gzip 63 kB); npx vitest run passed 16 of 16 tests (14 earlier plus 2 translation checks). Browser check to do: switch language, reload, and log in; the target values must match the backend.
Presentation slide idea: "Every label exists in English and German; a missing translation fails the build."

## Step 15: Food database (backend)
What: added the food catalogue: table foods (name, category, serving size and unit, calories, protein, carbohydrates, fat, fiber, ingredients), table food_allergens (one row per allergen a food contains), 20 seed foods, and the endpoints GET /api/foods (search by name, paged, at most 50 per page) and GET /api/foods/{id}.
Why:
- The specification requires foods with nutrition values and allergens, so meals and recommendations can be filtered later. Allergens are a separate table so one food can have several, and the database only accepts the allergen names from the specification.
- Nutrition values are stored per serving, so more nutrients can be added later as columns without changing the calculation.
- The page size is capped at 50 so one request cannot load the whole table.
- Lazy loading of allergens is done inside the service transaction, so the controller never touches the database.
Data check: for each seed food the calories were compared with the macronutrients (4 kcal per gram of protein and carbohydrate, 9 kcal per gram of fat). All 20 are within 20 %, which is expected for published tables. The values are approximate and must be checked against product labels before real use. This is also stated in the report.
Decision: allergen data is informational. The application must state that it cannot guarantee a food is safe (specification section 7).
Verification:
- mvn test: 23 tests run, 0 failures (includes 4 food service tests).
- Flyway applied migrations 3 (create foods) and 4 (seed foods).
- Live API test: GET /api/foods?query=egg returned "Egg, whole, hard-boiled" with calories 155 and allergen EGGS; GET /api/foods?size=50 reported 20 foods.
- Problems found during testing: the first requests returned 500 because the backend was still the old process (it had not been restarted after the new code). Restarting it fixed the problem. Note: a request to an unknown path also returns 500 because the global handler catches all exceptions; mapping missing routes to 404 is a possible later improvement.
Presentation slide idea: "Every food lists its allergens in a separate table, so a filter can exclude them later."

## Step 16: Recipes (backend and frontend)
What: added recipes with their ingredients (migration V9: tables recipes and recipe_ingredients, 6 starter recipes that use the seed foods). The backend calculates each recipe's nutrition per serving from its ingredients. New endpoints GET /api/recipes and GET /api/recipes/{id}. The frontend page /recipes shows filter chips (All, High protein, Under 21 min, Vegetarian), recipe cards, and a detail dialog with ingredients, steps and nutrition per serving. "Track one serving" writes one food-log entry per ingredient through the existing POST /api/food-log.
Why:
- Recipe nutrition is calculated, not stored. If a food's values change, every recipe that uses it stays correct.
- Logging a serving reuses the food log from Step 15, so there is one place where eating is recorded.
- The per-serving calculation is a static method with a unit test, so it can be checked without a database.
Decisions:
- Plan, Favorite, the pantry scanner, curated collections and the prompt builder are shown as "Soon", because their data and logic are not built yet.
- Recipe names, descriptions and steps stay in English, because they are database content, not interface text.
- The design chip "Zero-Watch <14g" was left out, because its meaning is unclear.
Problems and fixes:
- The shell reported a stray "EOF" error after writing the backend files. All files were checked and are present with the expected content.
- Known limitation: "Track one serving" sends one request per ingredient. If one request fails after others succeeded, the earlier entries remain. A single batch endpoint would fix this later.
Verification:
- Frontend (scratch copy): npx tsc -b passed, npx vitest run passed 23 of 23 tests, npx vite build passed.
- Backend: not compiled in the development sandbox (Maven Central is not reachable there). RecipeServiceTest (2 tests) must be run by the user with mvn clean test. Flyway must apply V9 and Hibernate schema validation must pass.
Presentation slide idea: "A recipe's calories are calculated from its ingredients, so the recipe and the food table can never disagree."

## Schritt 16: Rezepte (Backend und Frontend)
Was: Rezepte mit ihren Zutaten hinzugefügt (Migration V9: Tabellen recipes und recipe_ingredients, 6 Start-Rezepte mit den Seed-Lebensmitteln). Das Backend berechnet die Nährwerte pro Portion aus den Zutaten. Neue Endpunkte GET /api/recipes und GET /api/recipes/{id}. Die Frontend-Seite /recipes zeigt Filter-Chips (Alle, High Protein, Unter 21 Min., Vegetarisch), Rezeptkarten und einen Detaildialog mit Zutaten, Zubereitung und Nährwerten pro Portion. "Eine Portion tracken" schreibt pro Zutat einen Eintrag über den bestehenden Endpunkt POST /api/food-log.
Warum:
- Die Nährwerte von Rezepten werden berechnet, nicht gespeichert. Ändert sich ein Lebensmittel, bleiben alle Rezepte mit diesem Lebensmittel korrekt.
- Das Tracken einer Portion nutzt das Ernährungstagebuch aus Schritt 15, damit das Essen nur an einer Stelle erfasst wird.
- Die Berechnung pro Portion ist eine statische Methode mit Unit-Test und kann ohne Datenbank geprüft werden.
Entscheidungen:
- Planen, Favorit, Vorratsscanner, kuratierte Sammlungen und der Prompt-Generator sind als "Demnächst" markiert, weil ihre Daten und Logik noch fehlen.
- Rezeptnamen, Beschreibungen und Schritte bleiben auf Englisch, weil es Datenbankinhalte und keine Oberflächentexte sind.
- Der Designchip "Zero-Watch <14g" wurde weggelassen, da seine Bedeutung unklar ist.
Probleme und Lösungen:
- Die Shell meldete nach dem Schreiben der Backend-Dateien einen überflüssigen Fehler "EOF". Alle Dateien wurden geprüft und sind mit dem erwarteten Inhalt vorhanden.
- Bekannte Einschränkung: "Eine Portion tracken" sendet eine Anfrage pro Zutat. Schlägt eine Anfrage nach erfolgreichen anderen fehl, bleiben die früheren Einträge bestehen. Ein Batch-Endpunkt würde das später lösen.
Verifikation:
- Frontend (Arbeitskopie): npx tsc -b bestanden, npx vitest run 23 von 23 Tests bestanden, npx vite build bestanden.
- Backend: in der Entwicklungsumgebung nicht kompiliert (Maven Central ist dort nicht erreichbar). RecipeServiceTest (2 Tests) muss der Nutzer mit mvn clean test ausführen. Flyway muss V9 anwenden, und die Schema-Validierung von Hibernate muss bestehen.
Folienidee für die Präsentation: "Die Kalorien eines Rezepts werden aus seinen Zutaten berechnet, daher können Rezept und Lebensmitteltabelle nie voneinander abweichen."

## Step 17: Meal Planner page (frontend, layout only)
What: built the /meal-planner page to match the design. It shows a weekly grid (Monday to Sunday, four meal slots per day) and three cards. Planning, the plan generator, macro split and shopping from the plan are shown as "Soon".
Why: the design shows a planner, and the report needs the page to match it. The planner needs its own database table and endpoints, which we did not build in this step.
Decisions:
- Visual only. The design's numbers (2,500 kcal, 160 g protein, "98 % match", the sample meals) are not copied, because the app does not calculate them yet.
- Planner and Recipes stay separate. A saved weekly plan would be a later step.
Problems and fixes: the design image is small, so the layout was matched by eye. Compare it with the full-size design before the presentation.
Verification: npx tsc -b passed, npx vitest run passed 23 of 23 tests, npx vite build passed.
Presentation slide idea: "The planner page shows only what works; everything else is labelled Soon, not filled with invented numbers."

## Schritt 17: Wochenplaner (Frontend, nur Layout)
Was: die Seite /meal-planner wurde passend zum Design gebaut. Sie zeigt ein Wochenraster (Montag bis Sonntag, vier Mahlzeiten pro Tag) und drei Karten. Planung, Plan-Generator, Makro-Verteilung und Einkauf aus dem Plan sind als "Demnächst" markiert.
Warum: das Design zeigt einen Planer, und der Bericht soll die Seite mit dem Design vergleichen. Der Planer braucht eine eigene Datenbanktabelle und eigene Endpunkte, die in diesem Schritt noch nicht gebaut wurden.
Entscheidungen:
- Nur Layout. Die Zahlen des Designs (2.500 kcal, 160 g Eiweiß, "98 % Übereinstimmung", die Beispielmahlzeiten) wurden nicht übernommen, weil die App sie noch nicht berechnet.
- Planer und Rezepte bleiben getrennt. Ein gespeicherter Wochenplan wäre ein späterer Schritt.
Probleme und Lösungen: das Design-Bild ist klein, daher wurde das Layout nach Augenmaß angepasst. Vor der Präsentation mit dem Originalbild vergleichen.
Verifikation: npx tsc -b bestanden, npx vitest run 23 von 23 Tests bestanden, npx vite build bestanden.
Folienidee für die Präsentation: "Die Planer-Seite zeigt nur, was funktioniert; alles andere ist als Demnächst markiert und nicht mit erfundenen Zahlen gefüllt."

## Step 18: Recipe detail page (frontend)
What: the recipe card now opens its own page /recipes/:id, which replaces the dialog. The page uses the existing GET /api/recipes/{id}. It shows the steps, the nutrition per serving, the ingredients and a portion selector (1 to 8). The selector changes the ingredient amounts and the total calories, and "Track N portion(s)" logs exactly that many portions. The logging code moved to one shared function (lib/recipeTracking.ts), used by the list and the detail page.
Why:
- A separate page gives the recipe room for its steps and nutrition, as in the design.
- Scaling by portions is calculated from the stored recipe, so the numbers match the nutrition shown.
- One shared logging function means both pages write food-log entries the same way.
Decisions:
- Step timers, ingredient alternatives and the vitamin overview are "Soon". The design's sample numbers (620 kcal, 98 %, the sample products) are not copied.
- Recipe text stays in English, as before.
Problems and fixes: none in the frontend build. The backend endpoint GET /api/recipes/{id} already existed, so no backend change was needed.
Verification: npx tsc -b passed, npx vitest run passed 23 of 23 tests, npx vite build passed.
Presentation slide idea: "Changing the portion count recalculates the amounts from the same recipe data, so the logged food always matches what is shown."

## Schritt 18: Rezept-Detailseite (Frontend)
Was: die Rezeptkarte öffnet jetzt eine eigene Seite /recipes/:id, die den Dialog ersetzt. Die Seite nutzt den bestehenden Endpunkt GET /api/recipes/{id}. Sie zeigt Zubereitungsschritte, Nährwerte pro Portion, Zutaten und eine Portionsauswahl (1 bis 8). Die Auswahl ändert die Zutatenmengen und die Gesamtkalorien, und "{Anzahl} Portion(en) tracken" trägt genau so viele Portionen ein. Die Logik dafür liegt in einer gemeinsamen Funktion (lib/recipeTracking.ts), die Liste und Detailseite nutzen.
Warum:
- Eine eigene Seite bietet dem Rezept Platz für Schritte und Nährwerte, wie im Design.
- Die Skalierung nach Portionen wird aus den gespeicherten Rezeptdaten berechnet, daher stimmen die Zahlen mit den angezeigten Nährwerten überein.
- Eine gemeinsame Funktion sorgt dafür, dass beide Seiten Einträge gleich speichern.
Entscheidungen:
- Timer, Zutaten-Alternativen und die Vitamin-Übersicht sind als "Demnächst" markiert. Die Beispielzahlen des Designs (620 kcal, 98 %, die Beispielprodukte) wurden nicht übernommen.
- Rezepttexte bleiben wie bisher auf Englisch.
Probleme und Lösungen: beim Frontend-Build gab es keine Probleme. Der Backend-Endpunkt GET /api/recipes/{id} existierte bereits, daher war keine Backend-Änderung nötig.
Verifikation: npx tsc -b bestanden, npx vitest run 23 von 23 Tests bestanden, npx vite build bestanden.
Folienidee für die Präsentation: "Eine Änderung der Portionenzahl berechnet die Mengen aus denselben Rezeptdaten neu, daher stimmt das eingetragene Essen immer mit der Anzeige überein."

## Step 19: Today page (frontend)
What: built the /today page with real data from the food log for the chosen day and from the saved targets. It shows the energy balance (eaten, target, remaining or over), the macros and fiber as bars against their targets, the hydration goal, and the four meals with each logged food. Entries can be removed, and the day can be changed with previous and next buttons (not beyond today). The AI coach, the micronutrient audit and the fasting window are marked "Soon".
Why:
- The page reads the same endpoints as the dashboard (GET /api/food-log and GET /api/profile/targets), so the numbers agree across pages.
- Changing the day reuses the date parameter of the food log, so no new backend code was needed.
- Removing an entry reloads the day from the server instead of recalculating totals in the browser, so the totals always come from the database.
Decisions:
- The design's sample values (1,850 kcal, 420 kcal breakfast, the sample meal names, "98 % match") are not copied. Only logged data appears.
- Water intake is not stored yet, so the hydration card shows only the goal.
- Future days cannot be opened, because nothing can be logged for them.
Problems and fixes: none in the frontend build.
Verification: npx tsc -b passed, npx vitest run passed 23 of 23 tests, npx vite build passed.
Presentation slide idea: "The Today page shows only what was really logged; everything the app cannot calculate yet is labelled Soon."

## Schritt 19: Heute-Seite (Frontend)
Was: die Seite /today zeigt echte Daten aus dem Ernährungstagebuch des gewählten Tages und die gespeicherten Ziele. Sie zeigt die Energiebilanz (gegessen, Ziel, übrig oder darüber), Makros und Ballaststoffe als Balken gegen ihre Ziele, das Flüssigkeitsziel und die vier Mahlzeiten mit jedem eingetragenen Lebensmittel. Einträge lassen sich entfernen, und mit den Pfeilen wird der Tag gewechselt (nicht über heute hinaus). KI-Coach, Mikronährstoff-Check und Fastenfenster sind als "Demnächst" markiert.
Warum:
- Die Seite nutzt dieselben Endpunkte wie das Dashboard (GET /api/food-log und GET /api/profile/targets), damit die Zahlen auf allen Seiten übereinstimmen.
- Der Tageswechsel nutzt den Datumsparameter des Ernährungstagebuchs, daher war kein neuer Backend-Code nötig.
- Beim Entfernen eines Eintrags wird der Tag neu vom Server geladen, statt die Summen im Browser neu zu berechnen. So kommen die Summen immer aus der Datenbank.
Entscheidungen:
- Die Beispielwerte des Designs (1.850 kcal, 420 kcal Frühstück, die Beispielmahlzeiten, "98 % Übereinstimmung") wurden nicht übernommen. Es erscheinen nur tatsächlich eingetragene Daten.
- Die Wasseraufnahme wird noch nicht gespeichert, daher zeigt die Karte nur das Ziel.
- Zukünftige Tage lassen sich nicht öffnen, weil dafür nichts eingetragen werden kann.
Probleme und Lösungen: beim Frontend-Build gab es keine Probleme.
Verifikation: npx tsc -b bestanden, npx vitest run 23 von 23 Tests bestanden, npx vite build bestanden.
Folienidee für die Präsentation: "Die Heute-Seite zeigt nur tatsächlich eingetragene Daten; alles, was die App noch nicht berechnen kann, ist als Demnächst markiert."

## Step 20: Today page matched to the design (frontend)
What: rebuilt /today to follow the design's structure: header with the day and calendar week, day navigation, a day-status line, the calorie ring with consumed, remaining and BMR/TDEE, four macro cards with bars and "left" values, a hydration card with the goal, the meal pipeline with status and macro chips for each meal, and a column with the coach, micronutrient audit, metabolic curve and fasting window. The top bar shows the day's calories against the target.
Why: the report asks for the design to be followed closely. Every number on the page comes from the food log and the saved targets, so the page shows what the user actually logged.
Decisions:
- The design's sample values (1,850 kcal, 420 kcal breakfast, 98 %, "Metabolic sensor active", the sample meal descriptions) are not used. They would appear as the user's real data.
- Features the app does not have yet are shown as disabled and labelled "Soon": water buttons (+250/+500/+1000 ml), activity burn, sorting, edit and duplicate of meals, the AI coach, the micronutrient audit, the metabolic curve and the fasting window.
- The user chose this option (exact layout with real data) over adding the missing features or copying the sample values.
Problems and fixes: the first version used a simpler layout; it was replaced after the user asked for an exact match. The translation block was replaced with a script, which checks that exactly one block matched.
Verification: npx tsc -b passed, npx vitest run passed 23 of 23 tests, npx vite build passed. Visual comparison with the design still needs to be done in the browser.
Presentation slide idea: "The design shows what the app should look like; the numbers come from the database, and anything not built yet is labelled Soon."

## Schritt 20: Heute-Seite nach dem Design (Frontend)
Was: die Seite /today wurde so umgebaut, dass sie dem Aufbau des Designs folgt: Kopfzeile mit Tag und Kalenderwoche, Tageswechsel, Zeile zum Tagesstatus, Kalorienring mit aufgenommen, verbleibend und Grundumsatz/Gesamtumsatz, vier Makrokarten mit Balken und "übrig"-Werten, eine Flüssigkeitskarte mit Ziel, die Mahlzeiten-Pipeline mit Status und Makro-Chips je Mahlzeit sowie eine Spalte mit KI-Coach, Mikronährstoff-Audit, metabolischer Kurve und Fastenfenster. Die obere Leiste zeigt die Kalorien des Tages gegenüber dem Ziel.
Warum: der Bericht verlangt, dass das Design genau umgesetzt wird. Jede Zahl auf der Seite stammt aus dem Ernährungstagebuch und den gespeicherten Zielen, daher zeigt die Seite nur, was tatsächlich eingetragen wurde.
Entscheidungen:
- Die Beispielwerte des Designs (1.850 kcal, 420 kcal Frühstück, 98 %, "Metabolic sensor active", die Beispielbeschreibungen der Mahlzeiten) werden nicht übernommen. Sie würden wie echte Daten des Nutzers aussehen.
- Funktionen, die die App noch nicht hat, sind deaktiviert und als "Demnächst" markiert: Wasser-Buttons (+250/+500/+1.000 ml), Aktivitätsverbrauch, Sortierung, Bearbeiten und Duplizieren von Mahlzeiten, KI-Coach, Mikronährstoff-Audit, metabolische Kurve und Fastenfenster.
- Der Nutzer hat diese Variante gewählt (exaktes Layout mit echten Daten), statt die fehlenden Funktionen zu bauen oder die Beispielwerte zu übernehmen.
Probleme und Lösungen: die erste Fassung hatte ein einfacheres Layout; sie wurde ersetzt, nachdem der Nutzer eine genaue Übereinstimmung verlangt hatte. Der Übersetzungsblock wurde mit einem Skript ersetzt, das prüft, dass genau ein Block gefunden wird.
Verifikation: npx tsc -b bestanden, npx vitest run 23 von 23 Tests bestanden, npx vite build bestanden. Der Vergleich mit dem Design im Browser steht noch aus.
Folienidee für die Präsentation: "Das Design zeigt, wie die App aussehen soll; die Zahlen kommen aus der Datenbank, und alles, was noch nicht gebaut ist, ist als Demnächst markiert."

## Step 21: "Log meal" dialog from the header (frontend)
What: the "+ Log meal" button in the top bar now opens a dialog on every page, following the design. The dialog has the meal choice (breakfast, lunch, dinner, snack), today's remaining calories and macros, a search of the common and custom foods, quick picks, a list of results with selection, and a portion panel with an amount field, quick amounts (50, 100, 150, 180, 250) and the calories and macros for the chosen amount. Several foods can be selected, and "Log & close" writes one food-log entry per food to the chosen meal. After saving, every open page (Today, Dashboard, Food tracking) reloads its numbers.
Why:
- The button used to go to the food-tracking page. The design shows the logging as a dialog that can be opened from anywhere.
- The search and the entries use the existing endpoints (GET /api/foods, POST /api/food-log), so no backend change was needed.
- Reloading through one shared event keeps the numbers the same on every page after a meal is added.
Decisions:
- The design's "Zwischenmahlzeit" tab is not included, because the app's meal types are breakfast, lunch, dinner and snack.
- The AI plate scan, the barcode scanner, quick macros, the preparation methods, favorites and the filters "Frequent", "My recipes", "High protein" and "Verified" are disabled and labelled "Soon". Their data does not exist yet.
Problems and fixes:
- If one food fails while several are being saved, the foods saved before it stay in the log. The dialog reloads the pages in that case and shows the error. Saving everything in one request would fix this later.
Verification: npx tsc -b passed, npx vitest run passed 23 of 23 tests, npx vite build passed. The dialog still needs a manual test in the browser: search, select two foods, log, and check the Today page.
Presentation slide idea: "One button logs a meal from any page, and every page updates at once through a shared event."

## Schritt 21: Dialog "Mahlzeit erfassen" in der Kopfleiste (Frontend)
Was: der Button "+ Mahlzeit erfassen" in der oberen Leiste öffnet jetzt auf jeder Seite einen Dialog nach dem Design. Der Dialog enthält die Wahl der Mahlzeit (Frühstück, Mittagessen, Abendessen, Snack), die heute verbleibenden Kalorien und Makros, eine Suche in den allgemeinen und eigenen Lebensmitteln, Schnellwahl, eine Trefferliste mit Auswahl und einen Portionsbereich mit Mengenfeld, Schnellmengen (50, 100, 150, 180, 250) und den Kalorien und Makros für die gewählte Menge. Mehrere Lebensmittel können ausgewählt werden, und "Erfassen & Schließen" schreibt pro Lebensmittel einen Eintrag in die gewählte Mahlzeit. Danach laden alle offenen Seiten (Heute, Übersicht, Ernährungstracker) ihre Zahlen neu.
Warum:
- Der Button führte bisher zur Seite Ernährungstracker. Das Design zeigt das Erfassen als Dialog, der von überall geöffnet werden kann.
- Suche und Einträge nutzen die bestehenden Endpunkte (GET /api/foods, POST /api/food-log), daher war keine Backend-Änderung nötig.
- Ein gemeinsames Ereignis für das Neuladen hält die Zahlen auf allen Seiten nach dem Eintragen gleich.
Entscheidungen:
- Der Designreiter "Zwischenmahlzeit" fehlt, weil die App die Mahlzeiten Frühstück, Mittagessen, Abendessen und Snack kennt.
- KI-Teller-Scan, Barcode-Scanner, Schnell-Makros, Zubereitungsarten, Favoriten und die Filter "Häufig gegessen", "Eigene Rezepte", "High Protein" und "Verifiziert" sind deaktiviert und als "Demnächst" markiert, weil ihre Daten noch fehlen.
Probleme und Lösungen:
- Scheitert ein Lebensmittel beim Speichern mehrerer Lebensmittel, bleiben die davor gespeicherten im Tagebuch. In diesem Fall laden die Seiten neu, und der Fehler wird angezeigt. Ein Speichern aller Lebensmittel in einer Anfrage würde das später beheben.
Verifikation: npx tsc -b bestanden, npx vitest run 23 von 23 Tests bestanden, npx vite build bestanden. Der Dialog muss noch im Browser getestet werden: suchen, zwei Lebensmittel auswählen, erfassen und die Heute-Seite prüfen.
Folienidee für die Präsentation: "Ein Knopf erfasst eine Mahlzeit von jeder Seite, und alle Seiten aktualisieren sich gleichzeitig über ein gemeinsames Ereignis."

## Step 22: Quick entry tab in the add-meal window (backend and frontend)
What: the add-meal window has a second tab, "Schnell-Makros", with the quick-entry design. The user types calories and macros directly (protein, carbohydrates, fat, fiber in grams), sees the energy share of each macro and a plausibility check, and saves one entry to the chosen meal. New endpoint POST /api/food-log/quick. The entry is stored as one portion, with the name the user typed or "Quick entry" by default.
Why:
- Restaurant meals and estimates are not in the food database, so the user needs a way to log them.
- The plausibility line compares the kcal the user entered with the kcal calculated from the macros (4 kcal per gram of protein and carbohydrate, 9 kcal per gram of fat). It warns about inconsistent input without blocking the save.
- The table food_log_entries already allows entries without a food (food_id is nullable), so no database migration was needed.
Decisions:
- Saved templates, the time of the meal and auto-calculation are shown as "Soon". The design's template values (Protein-Shake Whey, Großer Salat & Öl) are not copied, because they are sample data. The time is not stored, and the templates need a new table.
- The design's extra meal tabs ("Snack 1", "Spätmahlzeit") are not included, because the app's meal types are breakfast, lunch, dinner and snack.
Problems and fixes: the backend could not be compiled in the development sandbox. FoodLogQuickEntryTest (2 tests) must be run with mvn clean test. The frontend build passed.
Verification:
- Frontend (scratch copy): npx tsc -b passed, npx vitest run passed 23 of 23 tests, npx vite build passed.
- Backend: FoodLogQuickEntryTest checks the default name and the trimming. The endpoint must be tested live once the backend runs.
Presentation slide idea: "Manual entries are stored as their own log rows, so restaurant meals count in the totals without being in the food database."

## Schritt 22: Schnellerfassung im Fenster "Mahlzeit erfassen" (Backend und Frontend)
Was: das Fenster "Mahlzeit erfassen" hat einen zweiten Reiter, "Schnell-Makros", mit dem Design der Schnellerfassung. Der Nutzer gibt Kalorien und Makros direkt ein (Eiweiß, Kohlenhydrate, Fett, Ballaststoffe in Gramm), sieht den Energieanteil jedes Makros und eine Plausibilitätsprüfung und speichert einen Eintrag in die gewählte Mahlzeit. Neuer Endpunkt POST /api/food-log/quick. Der Eintrag wird als eine Portion gespeichert, mit dem eingegebenen Namen oder "Quick entry" als Standard.
Warum:
- Restaurant-Mahlzeiten und Schätzungen stehen nicht in der Lebensmitteldatenbank, daher braucht der Nutzer eine Möglichkeit, sie zu erfassen.
- Die Plausibilitätszeile vergleicht die eingegebenen kcal mit den aus den Makros berechneten kcal (4 kcal pro Gramm Eiweiß und Kohlenhydrate, 9 kcal pro Gramm Fett). Sie warnt bei widersprüchlichen Angaben, ohne das Speichern zu blockieren.
- Die Tabelle food_log_entries erlaubt bereits Einträge ohne Lebensmittel (food_id ist optional), daher war keine Datenbankmigration nötig.
Entscheidungen:
- Gespeicherte Vorlagen, die Uhrzeit der Mahlzeit und die Autokalkulation sind als "Demnächst" markiert. Die Vorlagenbeispiele des Designs (Protein-Shake Whey, Großer Salat & Öl) wurden nicht übernommen, weil es Beispieldaten sind. Die Uhrzeit wird nicht gespeichert, und Vorlagen brauchen eine neue Tabelle.
- Die zusätzlichen Mahlzeit-Reiter des Designs ("Snack 1", "Spätmahlzeit") fehlen, weil die App die Mahlzeiten Frühstück, Mittagessen, Abendessen und Snack kennt.
Probleme und Lösungen: das Backend konnte in der Entwicklungsumgebung nicht kompiliert werden. FoodLogQuickEntryTest (2 Tests) muss mit mvn clean test ausgeführt werden. Der Frontend-Build war erfolgreich.
Verifikation:
- Frontend (Arbeitskopie): npx tsc -b bestanden, npx vitest run 23 von 23 Tests bestanden, npx vite build bestanden.
- Backend: FoodLogQuickEntryTest prüft den Standardnamen und das Kürzen des Namens. Der Endpunkt muss live getestet werden, sobald das Backend läuft.
Folienidee für die Präsentation: "Manuelle Einträge werden als eigene Tagebuchzeilen gespeichert, daher zählen Restaurant-Mahlzeiten in den Summen, ohne in der Lebensmitteldatenbank zu stehen."

## Step 23: "Create custom food" dialog matches the design (frontend)
What: the "Quick add food" button on the Food tracking page opens the "Create custom food" design. The left side has four sections: 1 basic information (name required, brand optional, category disabled as "Coming soon"), 2 serving size and reference basis (switch between "Per 100 g / ml" and "Per 1 portion", portion size and unit), 3 macronutrients (energy in kcal required, protein, carbohydrates, fat, fiber) and allergens. The right side has a live preview: energy split bar, nutrition facts table with kcal and kJ (kcal × 4.184), macro shares, and a plausibility check (within 10 %, at least 10 kcal). The footer has "Save & add another", which saves and clears the form while the dialog stays open, and "Save food", which saves and closes.
Why:
- The old dialog was a single plain form. The design shows the reference basis and a live preview, so the user sees the effect of each value before saving.
- The save still uses the existing validation (buildCustomFood) and the existing endpoint (POST /api/foods). No backend change was needed.
Decisions:
- Per 100 g / ml fixes the reference amount to 100. The portion size field is only active in "Per 1 portion" mode, so the value saved always matches the basis the user chose.
- Category, favorites, "available for quick pick and planner", and the sugar, saturated fat and salt details are disabled and labelled "Coming soon". The backend has no fields for them yet.
- The design's sample name and brand are not copied. Empty fields show neutral placeholders.
Problems and fixes:
- The dialog used to close after every save. The callback now receives a second value (addAnother). The Food tracking page closes the dialog only for a normal save.
Verification: npx tsc -b passed, npx vitest run passed 23 of 23 tests, npx vite build passed. Still to test in the browser: create a food per 100 g, create one per portion, use "Save & add another", and check the food in the search.
Presentation slide idea: "The preview shows the nutrition label while the user types, so wrong values are visible before they are saved."

## Schritt 23: Dialog "Eigenes Lebensmittel erstellen" nach dem Design (Frontend)
Was: der Button "Quick add food" auf der Seite Ernährungstracker öffnet das Design "Eigenes Lebensmittel erstellen". Links gibt es vier Abschnitte: 1 Basis-Informationen (Name Pflicht, Marke optional, Kategorie als "Demnächst" deaktiviert), 2 Portionsgröße und Referenzbasis (Umschalter "Pro 100 g / ml" und "Pro 1 Portion", Portionsgröße und Einheit), 3 Makronährstoffe (Brennwert in kcal Pflicht, Eiweiß, Kohlenhydrate, Fett, Ballaststoffe) und Allergene. Rechts steht eine Live-Vorschau: Balken der Energieverteilung, Nährwerttabelle mit kcal und kJ (kcal × 4,184), Anteile der Makros und eine Plausibilitätsprüfung (innerhalb von 10 %, mindestens 10 kcal). Die Fußzeile hat "Speichern & Weiteres anlegen", das speichert und das Formular leert, während der Dialog offen bleibt, und "Lebensmittel speichern", das speichert und schließt.
Warum:
- Der alte Dialog war ein einfaches Formular. Das Design zeigt die Referenzbasis und eine Live-Vorschau, damit der Nutzer die Wirkung jedes Wertes sieht, bevor er speichert.
- Das Speichern nutzt weiterhin die bestehende Prüfung (buildCustomFood) und den bestehenden Endpunkt (POST /api/foods). Eine Backend-Änderung war nicht nötig.
Entscheidungen:
- "Pro 100 g / ml" legt den Bezugswert auf 100 fest. Das Feld Portionsgröße ist nur im Modus "Pro 1 Portion" aktiv, so passt der gespeicherte Wert immer zur gewählten Basis.
- Kategorie, Favoriten, "Für Schnellwahl und Planer" sowie die Angaben zu Zucker, gesättigten Fettsäuren und Salz sind deaktiviert und als "Demnächst" markiert. Das Backend hat dafür noch keine Felder.
- Name und Marke aus dem Design werden nicht übernommen. Leere Felder zeigen neutrale Platzhalter.
Probleme und Lösungen:
- Der Dialog schloss sich bisher nach jedem Speichern. Der Rückruf bekommt jetzt einen zweiten Wert (addAnother). Die Seite Ernährungstracker schließt den Dialog nur beim normalen Speichern.
Verifikation: npx tsc -b bestanden, npx vitest run 23 von 23 Tests bestanden, npx vite build bestanden. Noch im Browser zu testen: ein Lebensmittel pro 100 g anlegen, eins pro Portion, "Speichern & Weiteres anlegen" verwenden und das Lebensmittel in der Suche prüfen.
Folienidee für die Präsentation: "Die Vorschau zeigt das Nährwertetikett, während der Nutzer tippt, daher sind falsche Werte schon vor dem Speichern sichtbar."

## Step 24: Full end-to-end run and fixes
What: ran the whole application (PostgreSQL 16, backend, frontend) and drove every page in a headless Chromium browser: sign-up with email code, login, profile setup, logging a meal, water, AI coach, meal plan generation, recipe to shopping list, shopping list, progress, analytics, summary, German language, phone width (375 px), logout.
Problems and fixes:
- Login failed with 403 when the app was opened as http://127.0.0.1:5173 instead of http://localhost:5173. The backend CORS list only allowed localhost, so Spring rejected the request, and the login page then wrongly sent the user to the email code screen. Fix: the default allowed origins now include both addresses (SecurityConfig).
- Profile form: the Sex and Goal button groups were inside a <label>. Clicking the label text (or the space between the buttons) pressed the first button, so "Male" or "Lose weight" could be selected by accident. Fix: these groups use a <fieldset> with a <legend> (ChoiceField in ProfileForm).
- Today page: the percentage badge of the "Carbohydrates" card overflowed the card. Fix: the card header wraps.
- Shopping list: the "Add an item" row used five fixed columns that did not fit the card at 1280 px, so the category list was cut off. Fix: two-column layout.
- README: the status still said "Foundation only" and listed Recharts, which is not used. Updated.
Not errors: TheMealDB returns 503 when the server has no internet access; the AI coach answers "not set up yet" without GEMINI_API_KEY.
Verification: mvn test 133 tests, 0 failures; npm run build passed; npx vitest run 101 of 101 passed; browser run without page errors.

## Step 25: Server-only API calls, no browser storage, responsive redesign
What:
- Session: login, sign-up, Google and refresh now set two httpOnly, SameSite=Lax cookies (nd_access on /api, nd_refresh on /api/auth). Tokens never reach JavaScript. Logout clears both. A filter rejects POST/PUT/PATCH/DELETE under /api without the X-Requested-With: NutriDay header, which blocks cross-site form posts against the cookie session.
- Google sign-in moved to the server: GET /api/auth/google/start redirects to Google with a state cookie, and /api/auth/google/callback checks the state, exchanges the code for an ID token and continues with the existing email code step. The Google script is no longer loaded in the browser. The button only shows when the server reports Google as configured (GET /api/auth/providers).
- Pantry scan: the on-device model (Transformers.js, downloaded from Hugging Face in the browser) was removed. The photo goes to POST /api/fridge/scan, which asks Gemini for a list of pantry foods (at most 15 unique names).
- No browser storage: language, the lunch tip dismissal (table user_preferences, GET/PATCH /api/users/me/preferences) and the last 8 barcode scans (table recent_barcode_scans, GET /api/foods/recent-scans) are stored per user. Migration V21.
- Redesign: a new design system chosen with the ui-ux-pro-max skill (profile "calorie and nutrition counter", minimal Swiss style) and checked with the VectorLab UX rules. Plus Jakarta Sans (self-hosted), one green accent, neutral canvas, white cards with a hairline border and a very light shadow, at most three font weights, no text under 12 px, 44 px touch targets, visible focus rings, reduced motion respected. Shared CSS classes (card, btn-primary, btn-secondary, input, chip, segmented, meter) replace the many one-off colour values.
- Responsive app shell: full sidebar from 1280 px, icon rail from 768 px, and on phones a top bar with a menu drawer (focus trap, Escape closes) plus a bottom tab bar with a central "log meal" button. Page content is capped at 1280 px; the shell spans the screen. Dialogs open full screen on phones.
- Auth pages: one centred card. Claims that were not true (HIPAA, "biometric", "+12k users", free trial, "remember device") were removed.
Problems and fixes:
- Dialogs were rendered inside a container with vertical spacing, which pushed the fixed overlay 24 px down. They now render into document.body (portal).
- On the Today page the food name was cut to "Ba..." on phones next to four buttons. The actions now sit on their own row.
Not done: the auth pages are still English only. FigCraft (a desktop design app) could not be used in the headless environment.
Verification: mvn test 139 tests, 0 failures; npx vitest run 101 of 101; npm run build passed; browser run of 11 pages at 375, 768 and 1280 px without horizontal overflow or page errors; localStorage, sessionStorage and document.cookie are empty in the browser (only the two httpOnly cookies exist); no request from the browser leaves localhost.
Presentation slide idea: "The browser talks to one server only. Keys, tokens and outside services stay on the backend."

## Schritt 25: API-Aufrufe nur im Backend, kein Browserspeicher, responsives Redesign
Was:
- Sitzung: Login, Registrierung, Google und Refresh setzen jetzt zwei httpOnly-Cookies mit SameSite=Lax (nd_access für /api, nd_refresh für /api/auth). Tokens erreichen JavaScript nicht mehr. Logout löscht beide. Ein Filter lehnt POST/PUT/PATCH/DELETE unter /api ohne den Header X-Requested-With: NutriDay ab und verhindert so Formular-Angriffe von fremden Seiten.
- Google-Anmeldung läuft auf dem Server: GET /api/auth/google/start leitet mit einem State-Cookie zu Google weiter, /api/auth/google/callback prüft den State, tauscht den Code gegen ein ID-Token und geht weiter zum bestehenden E-Mail-Code. Das Google-Skript wird im Browser nicht mehr geladen. Der Button erscheint nur, wenn der Server Google als eingerichtet meldet (GET /api/auth/providers).
- Vorratsscan: das Modell im Browser (Transformers.js, von Hugging Face geladen) wurde entfernt. Das Foto geht an POST /api/fridge/scan, das Gemini nach einer Liste von Lebensmitteln fragt (höchstens 15 eindeutige Namen).
- Kein Browserspeicher: Sprache, das Ausblenden des Mittagstipps (Tabelle user_preferences, GET/PATCH /api/users/me/preferences) und die letzten 8 Barcode-Scans (Tabelle recent_barcode_scans, GET /api/foods/recent-scans) werden pro Nutzer gespeichert. Migration V21.
- Redesign: ein neues Designsystem, gewählt mit dem Skill ui-ux-pro-max (Profil "Kalorien- und Nährwertzähler", minimaler Schweizer Stil) und geprüft mit den VectorLab-UX-Regeln. Schrift Plus Jakarta Sans (lokal eingebunden), eine grüne Akzentfarbe, neutraler Hintergrund, weiße Karten mit feinem Rand und sehr leichtem Schatten, höchstens drei Schriftstärken, kein Text unter 12 px, Touch-Flächen von 44 px, sichtbarer Fokus, reduzierte Bewegung wird beachtet. Gemeinsame CSS-Klassen (card, btn-primary, btn-secondary, input, chip, segmented, meter) ersetzen viele einzelne Farbwerte.
- Responsive App-Hülle: volle Seitenleiste ab 1280 px, Symbolleiste ab 768 px, auf dem Handy eine obere Leiste mit Menü (Fokusfalle, Escape schließt) und eine untere Tab-Leiste mit einem mittleren Button "Mahlzeit erfassen". Der Seiteninhalt ist auf 1280 px begrenzt, die Hülle nutzt die ganze Breite. Dialoge öffnen sich auf dem Handy im Vollbild.
- Anmeldeseiten: eine zentrierte Karte. Unwahre Angaben (HIPAA, "biometrisch", "+12k Nutzer", Testphase, "Gerät merken") wurden entfernt.
Probleme und Lösungen:
- Dialoge lagen in einem Container mit vertikalem Abstand, dadurch rutschte das feste Overlay 24 px nach unten. Sie werden jetzt in document.body gerendert (Portal).
- Auf der Seite Heute wurde der Lebensmittelname auf dem Handy neben vier Buttons zu "Ba..." gekürzt. Die Aktionen stehen jetzt in einer eigenen Zeile.
Nicht erledigt: die Anmeldeseiten sind weiterhin nur auf Englisch. FigCraft (eine Desktop-Design-App) ließ sich in der Umgebung ohne Bildschirm nicht nutzen.
Verifikation: mvn test 139 Tests, 0 Fehler; npx vitest run 101 von 101; npm run build bestanden; Browserlauf über 11 Seiten bei 375, 768 und 1280 px ohne horizontales Überlaufen und ohne Seitenfehler; localStorage, sessionStorage und document.cookie sind im Browser leer (nur die zwei httpOnly-Cookies existieren); keine Anfrage aus dem Browser verlässt localhost.
Folienidee für die Präsentation: "Der Browser spricht nur mit einem Server. Schlüssel, Tokens und externe Dienste bleiben im Backend."

## Step 26: Second redesign, "printed nutrition label"
What: the first redesign still looked like a generic AI dashboard (soft green, rounded cards, pastel pills, donut charts, "SOON" badges, headings such as "Intelligence suite"). The new look follows a printed nutrition label and a kitchen notebook:
- Warm paper background, black ink, one paprika accent for links, the active page and meters. Primary buttons are black.
- Newsreader (serif) for titles, card headings and figures; IBM Plex Sans for the interface; IBM Plex Mono for small labels. All fonts are bundled with the app.
- Square corners (3-4 px), thin ink borders and no card shadows. Each page title sits above a heavy rule, like the top of a label.
- The calorie donut is replaced by a large figure over a ruled scale with quarter ticks (CalorieFigure). Macro colours are fixed: protein paprika, carbohydrates mustard, fat dark grey.
- Pastel pills became plain text or thin boxed tags. Decorative badges ("Live tracker", "Custom", "Target active") and the icons inside inputs were removed.
- Features that are not built (marked "Soon" before) are no longer shown.
- Copy: headings such as "Today in focus", "Meal pipeline", "Deep Analytics & Nutrition Data" and "Nutritional Intelligence Copilot" became plain names ("Today", "Meals", "Analytics", "Macro suggestions") in English and German. "Certified food database" was removed because it was not true.
- New logo: a black square with a serif N between two rules and a paprika dot, plus the wordmark "Nutriday".
Verification: npx tsc -b passed, npx vitest run 101 of 101, npm run build passed, browser run of 11 pages at 375, 768 and 1280 px without horizontal overflow or page errors.

## Schritt 26: Zweites Redesign, "gedrucktes Nährwertetikett"
Was: das erste Redesign sah noch wie ein typisches KI-Dashboard aus (sanftes Grün, runde Karten, Pastell-Pillen, Ringdiagramme, "Demnächst"-Abzeichen, Überschriften wie "Intelligenz-Suite"). Das neue Aussehen orientiert sich an einem gedruckten Nährwertetikett und einem Küchennotizbuch:
- Warmer Papierhintergrund, schwarze Schrift, eine Paprika-Akzentfarbe für Links, die aktive Seite und Balken. Hauptbuttons sind schwarz.
- Newsreader (Serifenschrift) für Titel, Kartenüberschriften und Zahlen; IBM Plex Sans für die Oberfläche; IBM Plex Mono für kleine Beschriftungen. Alle Schriften werden mit der App ausgeliefert.
- Eckige Formen (3-4 px), feine Linien, keine Kartenschatten. Jeder Seitentitel steht über einer kräftigen Linie wie oben auf einem Etikett.
- Das Kalorien-Ringdiagramm ist durch eine große Zahl über einer Skala mit Vierteln ersetzt (CalorieFigure). Feste Makrofarben: Eiweiß Paprika, Kohlenhydrate Senf, Fett Dunkelgrau.
- Pastell-Pillen wurden zu normalem Text oder feinen Kästchen. Dekorative Abzeichen ("Live Tracker", "Eigenes", "Ziel aktiv") und Symbole in Eingabefeldern wurden entfernt.
- Nicht gebaute Funktionen (vorher "Demnächst") werden nicht mehr angezeigt.
- Texte: Überschriften wie "Heute im Fokus", "Mahlzeiten-Pipeline" oder "Ernährungs-Copilot" wurden zu einfachen Namen ("Heute", "Mahlzeiten", "Vorschläge für die Makros"), auf Englisch und Deutsch. "Zertifizierte Lebensmitteldatenbank" wurde entfernt, weil es nicht stimmte.
- Neues Logo: ein schwarzes Quadrat mit einem Serifen-N zwischen zwei Linien und einem Paprika-Punkt, dazu der Schriftzug "Nutriday".
Verifikation: npx tsc -b bestanden, npx vitest run 101 von 101, npm run build bestanden, Browserlauf über 11 Seiten bei 375, 768 und 1280 px ohne horizontales Überlaufen und ohne Seitenfehler.

## Step 27: Interaction design pass
What: the label design was calm but static. This step makes the app respond to the user, using the food theme of the project.
- Food colours: every nutrient has one colour on every page: protein tomato, carbohydrates wheat, fat olive, fiber leaf, water blue.
- Feedback: a short message (toast) after logging food, adding water, removing or duplicating an entry. Logging, water and removal offer "Undo" (the entries are deleted or added again through the existing API).
- Direct manipulation: a water glass that fills with the day's water; tapping it adds 250 ml. "Add food" on each meal card (Today and Dashboard) opens the log dialog with that meal already chosen.
- Data on demand: the new "Where the calories came from" bar (protein, carbohydrates, fat by kcal) and the chart bars on the Dashboard and Analytics pages show exact values on hover, keyboard focus or tap.
- Motion with a purpose: figures count up to their value, bars grow from zero, pages fade in. Everything is switched off when the system asks for reduced motion.
- Speed: keyboard shortcuts N (log a meal) and / (jump to the food search). Loading states are grey shapes in the page layout instead of "Loading...".
- Hover and press states on cards and buttons.
Problems and fixes:
- The hidden hover labels near the screen edge still counted toward the page width and caused sideways scrolling on phones. They are now removed from the layout until shown.
- A Tailwind class (border-current/30) is not valid in Tailwind 3.4 and broke the CSS build. Replaced.
Verification: npx tsc -b passed, npx vitest run 101 of 101, npm run build passed; browser test of each interaction (water glass and undo, energy bar label, meal-specific dialog, log toast and undo, N and / shortcuts, chart label); 11 pages at 375, 768 and 1280 px without horizontal overflow or page errors; localStorage and sessionStorage stay empty.

## Schritt 27: Interaktionsdesign
Was: das Etikett-Design war ruhig, aber statisch. Dieser Schritt lässt die App auf den Nutzer reagieren und nutzt dabei das Thema Essen.
- Lebensmittelfarben: jeder Nährstoff hat auf jeder Seite eine Farbe: Eiweiß Tomate, Kohlenhydrate Weizen, Fett Olive, Ballaststoffe Blatt, Wasser Blau.
- Rückmeldung: eine kurze Meldung (Toast) nach dem Erfassen, nach Wasser, nach dem Entfernen oder Duplizieren eines Eintrags. Erfassen, Wasser und Entfernen bieten "Rückgängig" an (über die vorhandene API).
- Direkte Bedienung: ein Wasserglas, das sich mit dem Wasser des Tages füllt; ein Tippen fügt 250 ml hinzu. "Lebensmittel hinzufügen" auf jeder Mahlzeitenkarte (Heute und Dashboard) öffnet den Dialog mit dieser Mahlzeit.
- Daten auf Abruf: der neue Balken "Woher die Kalorien kommen" (Eiweiß, Kohlenhydrate, Fett nach kcal) und die Diagrammbalken auf Dashboard und Auswertung zeigen genaue Werte bei Hover, Tastaturfokus oder Tippen.
- Bewegung mit Zweck: Zahlen zählen hoch, Balken wachsen, Seiten blenden ein. Alles ist aus, wenn das System reduzierte Bewegung verlangt.
- Tempo: Tastenkürzel N (Mahlzeit erfassen) und / (zur Lebensmittelsuche). Ladezustände sind graue Platzhalter im Seitenlayout statt "Wird geladen...".
- Hover- und Klickzustände auf Karten und Buttons.
Probleme und Lösungen:
- Die versteckten Hover-Beschriftungen am Bildschirmrand zählten zur Seitenbreite und verursachten auf dem Handy seitliches Scrollen. Sie sind jetzt bis zum Anzeigen aus dem Layout entfernt.
- Eine Tailwind-Klasse (border-current/30) ist in Tailwind 3.4 ungültig und brach den CSS-Build. Ersetzt.
Verifikation: npx tsc -b bestanden, npx vitest run 101 von 101, npm run build bestanden; Browsertest jeder Interaktion; 11 Seiten bei 375, 768 und 1280 px ohne horizontales Überlaufen und ohne Seitenfehler; localStorage und sessionStorage bleiben leer.

## Step 28: Dashboard redesign and the "Ask NutriDay" assistant (RAG)
What:
- Dashboard: one "Calorie status" card holds the calorie figure, remaining / active burn / BMR, the energy split bar and the four nutrient bars (each shows what is left on hover or focus). Water and the streak sit next to it. The four meals are one strip: calories against each meal's share of the target, what was eaten and a "+" that opens the log dialog for that meal. A new "Last 7 days" chart shows each day against the target (value on hover, today outlined, average and days within ±10 %). The separate meal chart, meal cards, fiber card and macro copilot card were removed because they repeated the same numbers.
- Assistant: a chat panel ("Ask NutriDay") opens from a button on every app page and from a card on the dashboard. The conversation is kept in memory only (not in browser storage, not on the server) and ends at logout.
- Backend: POST /api/assistant/chat and GET /api/assistant/status. Before every answer the backend retrieves the facts the model needs (retrieval-augmented generation): profile and targets, today's log and water, the last 7 days, the food preferences, and the four app recipes that best match the question. Recipes that conflict with the preferences (allergens, vegetarian, excluded foods; unknown allergen lists when something is avoided) are removed before ranking. The model is told to use only these facts; recipes named in the reply come back as links. One message every 3 seconds per user.
Problems and fixes:
- A test run against a local fake Gemini server found a formatting error (whole-number targets formatted as decimals). Fixed, and a unit test now runs the whole chat flow with realistic data.
Verification: mvn test 146 tests, 0 failures (7 new assistant tests); npx vitest run 103 of 103; npm run build passed; browser run of the dashboard and the chat panel at 1280 and 375 px; 11 pages at 375, 768 and 1280 px without overflow or page errors. Without GEMINI_API_KEY the panel explains how to set it up.

## Schritt 28: Dashboard-Redesign und der Assistent "NutriDay fragen" (RAG)
Was:
- Dashboard: eine Karte "Kalorienstatus" enthält die Kalorienzahl, Rest / aktiver Verbrauch / Grundumsatz, den Energie-Balken und die vier Nährstoffbalken (zeigen beim Hover den Rest). Wasser und die Serie stehen daneben. Die vier Mahlzeiten sind ein Streifen: Kalorien gegen den Anteil am Ziel, was gegessen wurde, und ein "+", das den Dialog für diese Mahlzeit öffnet. Ein neues Diagramm "Letzte 7 Tage" zeigt jeden Tag gegen das Ziel. Doppelte Karten wurden entfernt.
- Assistent: ein Chat-Fenster öffnet sich über einen Button auf jeder Seite und über eine Karte im Dashboard. Das Gespräch bleibt nur im Arbeitsspeicher und endet beim Abmelden.
- Backend: POST /api/assistant/chat und GET /api/assistant/status. Vor jeder Antwort holt das Backend die nötigen Fakten (Retrieval-Augmented Generation): Profil und Ziele, das heutige Tagebuch, die letzten 7 Tage, die Vorlieben und die vier passendsten Rezepte der App. Rezepte, die nicht zu den Vorlieben passen, werden vorher entfernt. Genannte Rezepte kommen als Links zurück.
Verifikation: mvn test 146 Tests, 0 Fehler; npx vitest run 103 von 103; npm run build bestanden; Browserlauf bei 1280 und 375 px ohne Fehler.

## Step 29: Anti-food-waste fridge
What:
- New page "Fridge" (menu: Plan). Items have an optional "use by" date. Typing a common food fills in a typical shelf life (for example chicken 2 days, milk 5, yogurt 7; English and German names); the date on the package always wins. Quick buttons: today, in 3 days, in 1 week.
- The list is grouped by urgency (expired, use today, use soon = 1-2 days, fresh, no date) with a coloured edge per group. Each item can be marked "Used" or "Thrown away", or removed without counting (for typos). The date can be changed in place.
- Waste score for the last 30 days: share of finished food that was eaten, with used and thrown-away counts.
- "Recipes that use your fridge": recipes that use soon-to-expire items come first; each card names those items.
- The dashboard shows a "Use these soon" card when something expires within two days. The assistant now knows these items and suggests using them first.
- The pantry photo scanner moved to the fridge page and fills in suggested dates for what it finds.
Backend: migration V22 (expires_on, added_on, table fridge_outcomes); PATCH /api/fridge/{id}; POST /api/fridge/{id}/outcome (USED or WASTED); GET /api/fridge/stats; urgency ranking in the fridge recommendations.
Verification: mvn test 155 tests, 0 failures (7 new); npx vitest run 107 of 107 (4 new); npm run build passed; migration applied on the local database; browser run of the whole flow at 1280 and 375 px without errors or horizontal overflow.

## Schritt 29: Kühlschrank gegen Lebensmittelverschwendung
Was:
- Neue Seite "Kühlschrank" (Menü: Planen). Lebensmittel haben ein optionales "Verbrauchen bis"-Datum. Für bekannte Lebensmittel wird eine typische Haltbarkeit vorgeschlagen (z. B. Hähnchen 2 Tage, Milch 5, Joghurt 7; deutsche und englische Namen); das Datum auf der Packung gilt immer.
- Die Liste ist nach Dringlichkeit gruppiert (abgelaufen, heute, bald = 1-2 Tage, frisch, ohne Datum). Jedes Lebensmittel kann als "Verbraucht" oder "Weggeworfen" markiert werden.
- Verschwendungswert der letzten 30 Tage: Anteil der verbrauchten Lebensmittel, die gegessen wurden.
- Rezepte mit bald ablaufenden Lebensmitteln stehen oben. Das Dashboard zeigt eine Karte "Bald verbrauchen", und der Assistent kennt diese Lebensmittel.
Verifikation: mvn test 155 Tests, 0 Fehler; npx vitest run 107 von 107; npm run build bestanden; Browserlauf bei 1280 und 375 px ohne Fehler.

## Step 30: Gamification (XP, levels, weekly challenges, badges)
What:
- New page "Achievements" (menu: Insights) and a level card on the dashboard.
- XP for healthy habits, calculated from data the app already has: logging food (+10), all three main meals (+10), water goal (+10), protein target (+10), calories within ±10 % of the target (+15), 5 portions of vegetables and fruit (+10, one portion = 80 g of foods in the VEGETABLE or FRUIT category), a fridge item used (+5), a weekly challenge (+50), a badge (+25). Eating far less than the target never earns XP.
- Eight levels with food names (Seedling, Sprout, Sapling, Home cook, Line cook, Chef, Head chef, Master chef), shown as a path.
- Five weekly challenges (Monday to Sunday): 5 a day, hydration week, protein week, log every meal, zero waste week (3 fridge items used and nothing thrown away). A challenge shows "missed" only when it can no longer be completed.
- Twelve badges drawn as stamps (first bite, 7- and 30-day streaks, early bird, well watered, protein pro, bullseye, garden plate, fiber fan, zero waste, fridge hero, challenger), with progress for the ones still to earn. A message celebrates a new badge once.
Backend: GET /api/gamification; migration V23 (user_badges, so an earned date never changes); XP, levels and challenges are calculated, not stored.
Verification: mvn test 165 tests, 0 failures (10 new); npx vitest run 107 of 107; npm run build passed; browser run in English and German at 1280 and 375 px without errors.

## Schritt 30: Gamification (XP, Level, Wochen-Challenges, Abzeichen)
Was:
- Neue Seite "Erfolge" und eine Level-Karte im Dashboard.
- XP für gesunde Gewohnheiten aus vorhandenen Daten (Erfassen, Wasser, Eiweiß, Kalorien im Zielbereich ±10 %, 5 Portionen Obst und Gemüse, verbrauchte Kühlschrank-Lebensmittel, Challenges, Abzeichen). Weniger zu essen als das Ziel bringt nie XP.
- Acht Level mit Küchen-Namen, fünf Wochen-Challenges (5 am Tag, Trinkwoche, Eiweißwoche, jede Mahlzeit erfassen, Woche ohne Verschwendung) und zwölf Abzeichen als Stempel. Neue Abzeichen werden einmal gefeiert.
Verifikation: mvn test 165 Tests, 0 Fehler; npx vitest run 107 von 107; npm run build bestanden; Browserlauf auf Englisch und Deutsch bei 1280 und 375 px ohne Fehler.

## Step 31: Feature batch 1 (settings, allergies, weekly report, seasonal calendar, eating out, smart shopping)
What:
- Settings page (gear next to logout): language, allergies, weekly report switch with a preview of the last 7 days and "send me the report now".
- Allergy warnings: a red "Contains your allergy" note on foods in search and in the log window, on recipe cards and recipe pages (wheat and gluten count together). Foods without allergen data get a softer "check the label" note.
- Weekly email report (opt-in): every Monday 8:00 Berlin time, in the user's language: days logged, average calories, days on target, protein, water, 5 a day, fridge used / thrown away, XP and new badges, plus one tip for the weakest area. Tips never suggest eating less (tested).
- In season: regional fruit and vegetables in Germany for each month, "new" for produce that starts that month, "add to list", and the app's recipes that use them.
- Eating out: a third tab in the log window with 29 common dishes (pizza, döner, sushi, currywurst, drinks...) in small / regular / large; values are labelled as estimates. A test checks that each dish's macros add up to its calories within 20 %.
- Smart shopping list: "Add to shopping list" in the meal plan now runs on the server: one serving per planned meal, added up per food, skipping what is in the fridge and what is already on the list.
Backend: migration V24 (allergens, weekly_report), scheduling, GET /api/reports/weekly, POST /api/reports/weekly/send, POST /api/shopping-items/from-plan.
Verification: mvn test 170 tests, 0 failures; npx vitest run 115 of 115; npm run build passed; weekly email checked through a local fake Brevo server; browser runs at 1280 and 375 px without errors.

## Step 32: Feature batch 2 (own recipes, food grade and swaps, hunger journal, meal prep)
What:
- Own recipes: "New recipe" on the recipes page opens a form with a food search for ingredients and a nutrition label that updates while typing (kcal, protein, carbs, fat, fibre per serving, share of energy per macro, allergy warning). Own recipes get a "Your recipe" chip, a "My recipes" filter, edit, and delete with a named confirmation. They are private: other users cannot see, plan or shop from them (tested), and starter recipes cannot be changed.
- Food grade A–E per 100 g or ml, shown on foods in search, the log window and the recipe editor. It is a simplified score (energy and fat count against, protein, fibre and plant foods count for) and the tooltip says it is not the official Nutri-Score. Foods counted in pieces get no grade.
- Healthier swaps: when a selected food is graded B–E, the log window shows up to three foods of the same kind with a better grade, closest in calories first; "Swap" replaces it and keeps the amount.
- Hunger journal: under each logged meal on the Today page, two 1–5 ratings (how full, how much energy). After four rated meals, the card "What keeps you full" lists foods eaten in at least two rated meals that kept the user full (average ≥ 3.5) or left them hungry (≤ 2.5), from the last 30 days.
- Meal prep: on a recipe page, cook 2–6 portions at once: one portion is planned per day from a chosen day and meal, the ingredients can go on the shopping list, and the leftovers go into the fridge with a use-by date 3 days later. Above 4 portions the app suggests freezing some.
Backend: migration V25 (recipes.owner_user_id, meal_feelings), POST/PUT/DELETE /api/recipes, GET /api/foods/{id}/swaps, PUT /api/feelings, GET /api/feelings, GET /api/feelings/insights, POST /api/meal-prep.
Verification: mvn test 181 tests, 0 failures (11 new); npx vitest run 118 of 118; npm run build passed; browser runs at 1280 and 375 px without page errors or horizontal overflow.

## Schritt 32: Funktionspaket 2 (eigene Rezepte, Lebensmittelnote und Alternativen, Hunger-Tagebuch, Meal Prep)
Was:
- Eigene Rezepte mit Zutatensuche und live berechneter Nährwerttabelle; bearbeiten, löschen (mit Bestätigung), Filter "Meine Rezepte". Eigene Rezepte sind privat.
- Vereinfachte Note A–E pro 100 g (nicht der offizielle Nutri-Score) und bis zu drei besser bewertete Alternativen derselben Art im Erfassen-Fenster.
- Hunger-Tagebuch: Sättigung und Energie (1–5) pro Mahlzeit; die Karte "Was dich satt macht" zeigt nach vier Bewertungen, welche Lebensmittel satt machen und welche nicht.
- Meal Prep: 2–6 Portionen auf mehrere Tage planen, Zutaten auf die Einkaufsliste, Reste mit Verbrauchsdatum in den Kühlschrank; ab 5 Portionen Hinweis zum Einfrieren.
Verifikation: mvn test 181 Tests, 0 Fehler; npx vitest run 118 von 118; npm run build bestanden; Browserlauf bei 1280 und 375 px ohne Fehler.

## Step 33: Feature batch 3 (friends leaderboard, budget meal plan, household)
What:
- Friends (menu: Insights): add a friend by email, accept or decline requests, and a weekly leaderboard (XP from Monday to today, then streak, then level). Friends only see first name, level, streak and weekly XP, never food or weight. Sending a request gives the same answer whether or not the address has an account, so the feature cannot be used to find out who uses the app (tested); requests are rate-limited.
- Budget meal plan: "Food budget per day" on the Generate Plan page. The planner shares what is left of the day's budget between the meals still to choose and prefers recipes within that share, falling back to the cheapest ones (tested). Costs are rough estimates from average German supermarket prices per kind of food; recipe cards and pages show "≈ € per serving".
- Household (Settings): create a household or join with an 8-character invite code (no look-alike characters, a short wait between attempts against guessing). Members share one fridge, shopping list and meal plan and can cook each other's recipes; food logs, weight and goals stay private. A chip on the shared pages says so. Leaving gives a member their own data back; the creator can remove members, make a new code, or end the household.
- Fix: the achievements page and leaderboard no longer fail for users without a profile (a caught "no profile" error had marked the database transaction for rollback).
Backend: migration V26 (friendships, households, household_members, meal_plan_preferences.daily_budget_cents); /api/friends, /api/household.
Verification: mvn test 187 tests, 0 failures (6 new); npx vitest run 123 of 123; npm run build passed; browser run with two accounts (request, accept, leaderboard, create and join household, shared fridge, leave) at 1280 and 375 px without page errors or horizontal overflow.

## Schritt 33: Funktionspaket 3 (Freunde-Rangliste, Budget-Essensplan, Haushalt)
Was:
- Freunde: Anfrage per E-Mail, wöchentliche XP-Rangliste. Freunde sehen nur Vorname, Level, Serie und Wochen-XP. Die App verrät nicht, ob eine E-Mail-Adresse ein Konto hat.
- Budget: Essensbudget pro Tag im Planer; günstigere Rezepte werden bevorzugt; geschätzte Kosten pro Portion und pro Tag.
- Haushalt: gründen oder mit Code beitreten; Kühlschrank, Einkaufsliste und Essensplan werden geteilt, Tagebuch, Gewicht und Ziele bleiben privat.
Verifikation: mvn test 187 Tests, 0 Fehler; npx vitest run 123 von 123; npm run build bestanden; Browserlauf mit zwei Konten bei 1280 und 375 px ohne Fehler.

## Step 34: Avatars and the end-of-day review
What:
- Avatar builder (page "Your avatar", reachable from the dashboard and by clicking the picture in the menu): skin, hair style and colour, eyes, smile, beard, extras (glasses, cap, headband, earrings), shirt and background, each shown as a small preview, plus "Surprise me" and a mood preview. Drawn as SVG, saved on the server (only option numbers, checked by a pattern). Users who have not built one get a starting avatar made from their email. Friends and household members see each other's avatars.
- Dashboard buddy (top of the dashboard): the avatar reacts to the day (happy, proud, hungry, worried) and says what to do next in a speech bubble; the breakfast / lunch / dinner chips open the log window for that meal; tapping the avatar makes it hop and gives a quick tip.
- End-of-day review: as soon as breakfast, lunch and dinner are logged, on any page, a message pops up once per day (the day is stored on the server, so it also shows once across devices). A day on target with enough protein and fibre gets "Great job today"; clearly too little food gets "You need to eat more" with snack ideas, never praise, so the app does not reward under-eating (tested); a day well over the target gets a calm tip for tomorrow, never blame.
- Fix: the household chip and settings now reload after another user signs in on the same tab.
Backend: migration V27 (user_preferences.avatar, day_review_shown_on); avatars added to the friends leaderboard and household members.
Verification: mvn test 188 tests, 0 failures; npx vitest run 133 of 133 (10 new); npm run build passed; browser run: build and save an avatar, two meals logged, dinner logged through the log window, the review popped up once and not again on the next page; 1280 and 375 px without page errors or horizontal overflow.

## Schritt 34: Avatare und Tagesrückblick
Was:
- Avatar-Editor (Haut, Haare, Augen, Lächeln, Bart, Extras, Shirt, Hintergrund), gespeichert auf dem Server; sichtbar im Menü, im Dashboard und bei Freunden und im Haushalt.
- Dashboard-Begleiter: Der Avatar reagiert auf den Tag, gibt Hinweise in einer Sprechblase und öffnet per Tipp das Erfassen der nächsten Mahlzeit.
- Tagesrückblick: Sobald Frühstück, Mittag- und Abendessen erfasst sind, erscheint einmal am Tag eine Nachricht: Lob für einen guten Tag, „Du musst mehr essen“ bei deutlich zu wenig Essen, ein ruhiger Tipp bei deutlich zu viel.
Verifikation: mvn test 188 Tests, 0 Fehler; npx vitest run 133 von 133; npm run build bestanden; Browserlauf bei 1280 und 375 px ohne Fehler.

## Step 35: Avatar first, and a mood that follows the day
What:
- New users build their avatar first ("Step 1 of 2"), then set up their program ("Step 2 of 2"). Until an avatar is saved, the dashboard shows a "Create your own avatar" prompt.
- The avatar's mood follows today's progress compared with the usual share of the day's energy by the time of day: sleepy before anything is logged in the morning, hungry when far behind, calm when a little behind, happy on pace, worried when the target is passed early; after dinner it follows the day review. The menu avatar shows the same mood, with the reason as a tooltip; the dashboard avatar has a progress ring and a mood caption.

## Step 36: Interaction and design batch
What:
- Dark mode: every colour is a CSS variable with a light and a dark set; a sun/moon button in the header and "Light / Dark / Like my device" in Settings (saved on the account, migration V28). Charts, rings and dialogs follow the theme.
- Page polish: sections rise in one after another, clickable cards lift on hover, buttons and icon buttons press in (all instant with reduced motion).
- Avatar reactions: after food or water is logged the avatar pops up with a short message (first log, protein or fibre boost, protein goal, energy target, a calm note when over, water goal) and "+XP" floats up; a new level opens a celebration.
- Drill-downs: week chart days open that day, nutrient rows open Analytics, logged foods get - / + buttons (5 / 10 / 25 / 50 g steps by size).
- Ctrl+K command palette (and a search button): pages, actions (log a meal, ask NutriDay, switch theme, new recipe), "Log <food>" and "Ask NutriDay: <text>".
- Swipe on touch screens: fridge items right = used, left = thrown away; logged foods left = remove (with undo).
- First-visit tour: four steps with the avatar (buddy, log button, water, search), shown once per account (saved on the server).
- Fixes: the next meal follows the clock (no breakfast prompt in the afternoon), a day with lunch and dinner counts as complete, no "on track" when the target is already passed, household chip wording for one member.
Verification: mvn test 189 tests, 0 failures; npx vitest run 146 of 146; npm run build passed; browser runs: tour, palette, drill-down, steppers, swipe, reactions with XP, light and dark, English and German, 1280 and 375 px without page errors or horizontal overflow.

## Schritt 36: Interaktion und Design
Was: Dunkelmodus (Kopfzeile und Einstellungen), Einblend-Animationen und Rückmeldung bei Klicks, Avatar-Reaktionen mit „+XP“ und Level-Feier, klickbare Wochenbalken und Nährwerte, − / + für Mengen, Befehlspalette (Strg K), Wischgesten auf dem Handy, Einführungstour beim ersten Besuch.
Verifikation: mvn test 189 Tests, 0 Fehler; npx vitest run 146 von 146; npm run build bestanden; Browserläufe hell und dunkel, Englisch und Deutsch, 1280 und 375 px ohne Fehler.
