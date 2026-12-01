FROM node:24-bookworm-slim AS web
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM rust:1-bookworm AS server
WORKDIR /src
# Dependensi dikompilasi dulu dengan main kosong, jadi lapisan ini ter-cache selama Cargo.toml tetap.
COPY server-rs/Cargo.toml ./
RUN mkdir src && echo 'fn main() {}' > src/main.rs && cargo build --release && rm -rf src
COPY server-rs/src ./src
RUN touch src/main.rs && cargo test --release && cargo build --release

FROM debian:bookworm-slim
# Font Liberation/Carlito/Caladea sepadan metrik dengan Times New Roman/Arial/Calibri/Cambria,
# jadi pemisahan halaman di preview mendekati Word.
RUN apt-get update \
 && apt-get install -y --no-install-recommends libreoffice-writer python3-uno poppler-utils \
    fonts-liberation fonts-crosextra-carlito fonts-crosextra-caladea \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY server/convert.py ./server/convert.py
COPY --from=web /app/dist ./dist
COPY --from=server /src/target/release/paperforge-server /usr/local/bin/paperforge-server
ENV PORT=8080
EXPOSE 8080
CMD ["paperforge-server"]
