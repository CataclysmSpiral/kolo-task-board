FROM maven:3.9.9-eclipse-temurin-21 AS build

WORKDIR /workspace

COPY pom.xml .
RUN mvn -B -ntp dependency:go-offline

COPY src ./src
RUN mvn -B -ntp package -DskipTests \
    && executable_jar="$(find target -maxdepth 1 -type f -name '*.jar' ! -name '*.original' | head -n 1)" \
    && test -n "$executable_jar" \
    && cp "$executable_jar" /workspace/application.jar

FROM eclipse-temurin:21-jre-jammy AS runtime

RUN groupadd --system kolo \
    && useradd --system --gid kolo --home-dir /app --shell /usr/sbin/nologin kolo

WORKDIR /app

COPY --from=build --chown=kolo:kolo /workspace/application.jar ./application.jar

USER kolo

EXPOSE 8080

ENV JAVA_OPTS=""

ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -jar /app/application.jar"]
