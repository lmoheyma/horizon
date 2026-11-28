# Banc webserv : clients et serveurs de référence sur le loopback (aucun accès réseau requis).
# Lancé avec --platform linux/amd64 --network none ; aucune capacité, ni --privileged, ni socket Docker.
# g++ (C++98) pour les programmes jouets ; curl, nc, telnet, siege pour interroger ;
# python3 (http.server), nginx (référence du sujet), php-cgi (un CGI réel) comme serveurs de comparaison ;
# iproute2 (ss), procps (ps) pour observer. strace écarté : il ne trace pas sous émulation amd64 (Rosetta).
# Épinglés : les trois paquets de la poche « release » de jammy (versions figées), comme le banc ft_irc ;
# curl, nginx-core, php8.1-cgi et g++ suivent jammy-updates (versions relevées dans la carte).
# Voir docs/ressources/webserv-carte.md (en-tête et Annexe A).
FROM ubuntu:22.04
ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update && apt-get install -y --no-install-recommends \
      g++ curl netcat-openbsd=1.218-4ubuntu1 telnet=0.17-44build1 siege=4.0.7-1build3 python3 nginx-core php8.1-cgi iproute2 procps \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /w
