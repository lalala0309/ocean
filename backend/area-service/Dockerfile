FROM maven:3.9-eclipse-temurin-21 AS build

WORKDIR /app

COPY pom.xml .
COPY src ./src

RUN mvn clean package -DskipTests


FROM eclipse-temurin:21-jre

WORKDIR /app

COPY --from=build /app/target/*.jar /app/app.jar

# Copy toàn bộ dữ liệu địa lý vào image
COPY geographic-data/geojson/ /app/geographic-data/geojson/

EXPOSE 8086

ENTRYPOINT ["java", "-jar", "/app/app.jar"]
