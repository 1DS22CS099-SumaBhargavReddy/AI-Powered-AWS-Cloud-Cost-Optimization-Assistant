# =========================================================================
# Multi-Stage Production Dockerfile for AI FinOps Assistant
# Builds React Frontend + Spring Boot Backend into a Single Optimized Image
# =========================================================================

# --- Stage 1: Build React Frontend ---
FROM node:22-alpine AS frontend-builder
WORKDIR /app/frontend

COPY frontend/package*.json ./
RUN npm ci || npm install

COPY frontend/ ./
RUN npm run build

# --- Stage 2: Build Spring Boot Backend ---
FROM maven:3.9.6-eclipse-temurin-21-alpine AS backend-builder
WORKDIR /app

COPY backend/pom.xml ./backend/
RUN mvn -f backend/pom.xml dependency:go-offline -B || true

COPY backend/src ./backend/src/
# Inject the compiled frontend assets directly into Spring Boot static web directory
COPY --from=frontend-builder /app/frontend/dist ./backend/src/main/resources/static/

RUN mvn -f backend/pom.xml clean package -DskipTests

# --- Stage 3: Lightweight Production JRE Runtime ---
FROM eclipse-temurin:21-jre-alpine AS runner
WORKDIR /app

# Create volume mount point for persistent H2 database and generated reports
RUN mkdir -p /app/data && chmod 777 /app/data
VOLUME /app/data

# Copy executable jar from builder stage
COPY --from=backend-builder /app/backend/target/*.jar app.jar

# Cloud platform dynamic port binding (Render/Railway/Cloud Run/AWS App Runner)
ENV PORT=8080 \
    SPRING_DATASOURCE_URL="jdbc:h2:file:/app/data/cloudcost_db;DB_CLOSE_DELAY=-1;DB_CLOSE_ON_EXIT=FALSE"

EXPOSE 8080

ENTRYPOINT ["java", "-Djava.security.egd=file:/dev/./urandom", "-jar", "app.jar"]
