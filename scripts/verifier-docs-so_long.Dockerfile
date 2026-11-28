# Banc so_long : le banc C de libft + X11, Xvfb et la MiniLibX Linux (42Paris/minilibx-linux, commit figé).
# Construire : docker build --platform linux/amd64 -f scripts/verifier-docs-so_long.Dockerfile -t horizon-docs-verif-so_long:22.04-amd64 scripts
# Lancer :    docker run --rm --platform linux/amd64 IMAGE bash --posix -c 'Xvfb :9 -screen 0 1280x1024x24 2>/dev/null & export DISPLAY=:9; ...'
# Ne pas finir la commande par xvfb-run : bash l'exécute en PID 1 et xvfb-run attend sans fin le signal de Xvfb (relevé le 2026-11-07).
# Compiler : cc ... -I/opt/minilibx-linux -L/opt/minilibx-linux -lmlx -lXext -lX11
FROM ubuntu:22.04
ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update && apt-get install -y --no-install-recommends \
      build-essential valgrind libbsd-dev clang make binutils \
      libx11-dev libxext-dev xvfb xauth x11-utils xdotool git ca-certificates \
    && rm -rf /var/lib/apt/lists/*
ARG MLX_COMMIT=f07d00f07c5c652223f505b526f84dab73cf2598
RUN git clone https://github.com/42Paris/minilibx-linux.git /opt/minilibx-linux \
    && cd /opt/minilibx-linux && git checkout "$MLX_COMMIT" \
    && make \
    && rm -rf .git
WORKDIR /w
