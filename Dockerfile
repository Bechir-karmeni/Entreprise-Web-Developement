# Production image: the React website is built and bundled into the Spring Boot server,
# so the whole app runs as one service on one address (used for hosting, for example on Render).
# For local development use start-backend.cmd / start-frontend.cmd or docker-compose.yml instead.

FROM node:22-alpine AS web
WORKDIR /web
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM maven:3.9.11-eclipse-temurin-21 AS api
WORKDIR /app
COPY backend/pom.xml .
RUN mvn -q -B dependency:go-offline
COPY backend/src ./src
COPY --from=web /web/dist ./src/main/resources/static
RUN mvn -q -B package -DskipTests

FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=api /app/target/*.jar app.jar
ENV COOKIE_SECURE=true
EXPOSE 8080
# Small hosting plans have 512 MB of memory: let the JVM use most of it, not more.
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "app.jar"]
