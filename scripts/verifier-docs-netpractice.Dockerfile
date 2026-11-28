# Banc NetPractice : calculs d'adresses et routage Linux sur des réseaux jouets (aucun accès réseau requis).
# Natif (arm64 sur Mac) : rien ici ne dépend de l'architecture.
# Calculs (ipcalc, sipcalc, python3, bc) : aucune capacité. ip link/addr/route add : --network none --cap-add NET_ADMIN.
# ip netns (plusieurs machines) : en plus --cap-add SYS_ADMIN. Voir docs/ressources/netpractice-carte.md, §5.B.
FROM ubuntu:22.04
ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update && apt-get install -y --no-install-recommends iproute2 iputils-ping iputils-arping ipcalc sipcalc python3 bc && rm -rf /var/lib/apt/lists/*
WORKDIR /w
