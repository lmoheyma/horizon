# Banc ft_irc : sockets TCP sur le loopback, poll, et le protocole IRC observé sur des originaux.
# amd64 (comme le cluster, émulé sur un Mac à puce Apple). Se lance avec --network none : le loopback reste là.
# g++ 11.4 (C++98) pour les jouets ; nc (netcat-openbsd) et python3 pour écouter ou interroger ;
# ngircd = serveur IRC de référence ; irssi et weechat-headless = clients réels dont on capture les octets.
# Les quatre paquets épinglés viennent de la poche « release » de jammy (versions figées).
# Voir docs/ressources/ft_irc-carte.md (en-tête et Annexe A).
FROM ubuntu:22.04
ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update && apt-get install -y --no-install-recommends build-essential python3 iproute2 procps \
      netcat-openbsd=1.218-4ubuntu1 ngircd=26.1-1 irssi=1.2.3-1ubuntu4 weechat-headless=3.5-1 \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /w
