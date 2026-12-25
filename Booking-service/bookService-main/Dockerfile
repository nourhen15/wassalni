# Stage 1: Build the application
FROM maven:3.9-eclipse-temurin-17-alpine AS builder
WORKDIR /app
COPY pom.xml .
RUN mvn dependency:go-offline
COPY src ./src
RUN mvn clean package -DskipTests

# Stage 2: Create the runtime image
FROM eclipse-temurin:17-jre-alpine
WORKDIR /app

COPY --from=builder /app/target/*.jar app.jar

# Copier le fichier de config (optionnel si tu veux l'override au runtime)

EXPOSE 8081

ENTRYPOINT ["java", \
  "-jar", "app.jar", \
  "--spring.config.location=classpath:/,file:./config/", \
  "--spring.datasource.url=jdbc:mysql://${DB_HOST:=mysql}:3306/booking_db?createDatabaseIfNotExist=true", \
  "--spring.datasource.username=${DB_USER:=root}", \
  "--spring.datasource.password=${DB_PASSWORD:=}", \
  "--eureka.client.service-url.defaultZone=http://admin:${EUREKA_PASSWORD}@${EUREKA_HOST:=eureka-server}:8761/eureka/", \
  "--ml.service.url=http://${ML_HOST:=ml-service}:5001", \
  "--ticket.mail.gateway-url=http://${GATEWAY_HOST:=gateway}:9090" \
]