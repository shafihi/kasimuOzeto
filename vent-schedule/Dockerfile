# Stage 1: build the React app into static files.
FROM node:22-alpine AS frontend
WORKDIR /build
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Stage 2: build the Spring Boot JAR, with the React files bundled inside it.
FROM eclipse-temurin:21-jdk AS backend
WORKDIR /build
COPY .mvn .mvn
COPY mvnw pom.xml ./
RUN ./mvnw -q dependency:go-offline
COPY src src
COPY --from=frontend /build/dist src/main/resources/static
RUN ./mvnw -q package -DskipTests

# Stage 3: a small runtime image with only the JRE and the JAR.
FROM eclipse-temurin:21-jre
RUN useradd --system --create-home ventschedule
USER ventschedule
WORKDIR /app
COPY --from=backend /build/target/vent-schedule-*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
