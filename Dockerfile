FROM node:22-alpine AS ui
WORKDIR /ui
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ .
RUN npm test && npm run build

FROM maven:3.9-eclipse-temurin-17 AS api
WORKDIR /api
COPY backend/pom.xml .
COPY backend/src src
COPY --from=ui /ui/dist/ src/main/resources/static/
RUN mvn -B -ntp package

FROM eclipse-temurin:17-jre
WORKDIR /app
COPY --from=api /api/target/interviewiq-1.0.0.jar app.jar
ENV SPRING_PROFILES_ACTIVE=cloud
USER 10001
ENTRYPOINT ["java","-XX:MaxRAMPercentage=52","-XX:ActiveProcessorCount=2","-jar","app.jar"]
