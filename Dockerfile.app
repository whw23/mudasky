# 生产一体化应用：静态前端 + OpenResty + FastAPI；最终阶段不包含 Node.js。

FROM node:24-alpine AS frontend-builder
RUN corepack enable && corepack prepare pnpm@10.33.0 --activate
WORKDIR /build
COPY frontend/package.json frontend/pnpm-lock.yaml* ./
RUN pnpm install --frozen-lockfile
COPY frontend/ ./
ARG BUILD_VERSION=dev
RUN printf '{\n  "version": "%s"\n}\n' "${BUILD_VERSION}" > public/version.json \
    && pnpm build


FROM python:3.14-slim-bookworm AS backend-builder
WORKDIR /app
COPY backend/shared/ ./shared/
COPY backend/api/ ./api/
COPY backend/scripts/ ./scripts/
COPY backend/alembic/ ./alembic/
COPY backend/alembic.ini backend/pyproject.toml ./
RUN pip install --no-cache-dir ./shared ./api
RUN python -m compileall -b shared/app/ api/api/ scripts/ \
    && find shared/app/ api/api/ scripts/ -name "*.py" -delete
RUN chmod +x scripts/start-app.sh


FROM openresty/openresty:bookworm AS gateway-builder
RUN apt-get update \
    && apt-get install -y --no-install-recommends perl curl openresty-opm \
    && rm -rf /var/lib/apt/lists/* \
    && opm get SkyLothar/lua-resty-jwt \
    && opm get ledgetech/lua-resty-http
WORKDIR /src
COPY gateway/lua/ ./lua/
RUN mkdir -p out \
    && for f in lua/*.lua; do \
         name=$(basename "$f" .lua); \
         /usr/local/openresty/luajit/bin/luajit -b "$f" "out/${name}.luac"; \
       done


FROM python:3.14-slim-bookworm AS runner
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
       supervisor curl libpcre3 libpcre2-8-0 libssl3 zlib1g \
    && rm -rf /var/lib/apt/lists/*

ENV PATH=/usr/local/openresty/bin:$PATH \
    PYTHONUNBUFFERED=1 \
    MEDIA_ROOT=/media \
    IMAGE_X_ACCEL_PREFIX=/internal/media/ \
    BACKEND_URL=http://127.0.0.1:8000

WORKDIR /app
COPY --from=gateway-builder /usr/local/openresty /usr/local/openresty
COPY --from=backend-builder /usr/local/lib/python3.14/site-packages /usr/local/lib/python3.14/site-packages
COPY --from=backend-builder /usr/local/bin /usr/local/bin
COPY --from=backend-builder /app/ /app/
COPY --from=frontend-builder /build/out/ /usr/share/nginx/html/
COPY gateway/nginx.conf /usr/local/openresty/nginx/conf/nginx.conf
COPY gateway/conf.d/ /etc/nginx/conf.d/
COPY --from=gateway-builder /src/out/ /usr/local/openresty/nginx/lua/
COPY deploy/supervisord.conf /etc/supervisor/conf.d/app.conf

RUN mkdir -p /media /usr/local/openresty/nginx/logs \
    && ln -sf /dev/stdout /usr/local/openresty/nginx/logs/access.log \
    && ln -sf /dev/stderr /usr/local/openresty/nginx/logs/error.log

ARG BUILD_VERSION=dev
ENV BUILD_VERSION=${BUILD_VERSION}
EXPOSE 80
CMD ["sh", "scripts/start-app.sh"]
