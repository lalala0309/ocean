FROM eclipse-temurin:21-jdk

WORKDIR /app

COPY target/booking-service-0.0.1-SNAPSHOT.jar /app/app.jar

RUN jar tf /app/app.jar > /dev/null

ENTRYPOINT ["java", "-Xms128m", "-Xmx256m", "-jar", "/app/app.jar"]
