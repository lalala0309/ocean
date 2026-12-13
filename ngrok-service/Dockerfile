FROM ngrok/ngrok:3 AS source

FROM debian:bookworm-slim

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --gid 1000 ngrok \
    && useradd --uid 1000 --gid 1000 --create-home ngrok

COPY --from=source /bin/ngrok /usr/local/bin/ngrok

ENV HOME=/home/ngrok

WORKDIR /home/ngrok

USER 1000:1000

ENTRYPOINT ["/usr/local/bin/ngrok"]