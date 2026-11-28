# Banc Inception : outils des services, sans démon Docker (docs/ressources/inception-carte.md, en-tête et §5.B).
# Debian 12 « bookworm » = l'avant-dernière stable de Debian à la date de la carte (le sujet : « penultimate stable version of Alpine or Debian »).
# Natif (arm64 sur Mac) : rien de ce qui est vérifié ici ne dépend de l'architecture.
# Lancé par les pages avec : docker run --rm --init --network none IMAGE bash --posix -c '…' (loopback seul ; ni socket Docker, ni --privileged, ni capacité ajoutée).
# docker-ce-cli + docker-compose-plugin : seulement pour `docker compose config` (lecture d'un compose jouet, aucun démon) ; versions de Docker Desktop 4.62.0 (Engine 29.2.1, Compose 5.0.2).
# hadolint : lecture de Dockerfile jouets, binaire officiel épinglé par sha256.
FROM debian:12.15
ENV DEBIAN_FRONTEND=noninteractive
ARG TARGETARCH
RUN apt-get update && apt-get install -y --no-install-recommends \
      ca-certificates curl gnupg openssl nginx php8.2-fpm php8.2-cli libfcgi-bin \
      mariadb-server mariadb-client procps iproute2 python3 \
    && install -m 0755 -d /etc/apt/keyrings \
    && curl -fsSL https://download.docker.com/linux/debian/gpg -o /etc/apt/keyrings/docker.asc \
    && echo "deb [signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/debian bookworm stable" > /etc/apt/sources.list.d/docker.list \
    && apt-get update && apt-get install -y --no-install-recommends \
      docker-ce-cli=5:29.2.1-1~debian.12~bookworm docker-compose-plugin=5.0.2-1~debian.12~bookworm \
    && case "$TARGETARCH" in \
         arm64) h=hadolint-linux-arm64; s=f6198ef8090f404dbb771abfee086eb8c48ac177f30da7fd3510aca35b344b5d ;; \
         amd64) h=hadolint-linux-x86_64; s=c7187db94eeeeca956519a6af171adc31453941a1e777961f6e680f697c8c507 ;; \
         *) echo "architecture non prévue : $TARGETARCH" >&2; exit 1 ;; \
       esac \
    && curl -fsSL -o /usr/local/bin/hadolint "https://github.com/hadolint/hadolint/releases/download/v2.15.1/$h" \
    && echo "$s  /usr/local/bin/hadolint" | sha256sum -c - && chmod 0755 /usr/local/bin/hadolint \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /w
