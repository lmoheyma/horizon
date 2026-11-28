# Banc Born2beroot : Debian stable (« latest stable version of Debian », sujet v5.2) = Debian 13 trixie.
# Pas de VM ni de privilège : on vérifie la syntaxe et la lecture des fichiers, pas un système démarré.
FROM debian:13.7
ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update && apt-get install -y --no-install-recommends \
      sudo libpam-pwquality libpwquality-tools openssh-server ufw cron lvm2 \
      cracklib-runtime procps iproute2 passwd login util-linux apparmor-utils bsdextrautils wtmpdb \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /w
