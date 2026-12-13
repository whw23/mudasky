#!/bin/bash
# GitHub Actions 专用：在一次性 Compose 项目和数据卷中运行完整 E2E。
set -euo pipefail

if [ "${GITHUB_ACTIONS:-}" != "true" ] && [ "${ALLOW_LOCAL_CI_E2E:-}" != "1" ]; then
  echo "本地运行需显式设置 ALLOW_LOCAL_CI_E2E=1，并确保测试端口未被占用。" >&2
  exit 1
fi

cd "$(dirname "$0")/.."
export COMPOSE_PROJECT_NAME="mudasky-ci-${GITHUB_RUN_ID:-$$}"
export GATEWAY_PORT="${GATEWAY_PORT:-18080}"
export DB_EXTERNAL_PORT="${DB_EXTERNAL_PORT:-15432}"
export BASE_URL="http://127.0.0.1:${GATEWAY_PORT}"
export DEBUG=true
export SEED_USER_1_USERNAME=ci_admin
export SEED_USER_1_PASSWORD='CiAdmin123!'
export INTERNAL_SECRET=ci_internal_secret

export DB_HOST=127.0.0.1
export DB_PORT="$DB_EXTERNAL_PORT"
export DB_NAME=mudasky
export DB_USER=mudasky
export DB_PASSWORD=ci_test_password

CI_ENV_DIR=$(mktemp -d)
export BACKEND_ENV_FILE="$CI_ENV_DIR/backend.env"
export GATEWAY_ENV_FILE="$CI_ENV_DIR/gateway.env"
export DB_ENV_FILE="$CI_ENV_DIR/db.env"

cleanup() {
  local log_dir="${E2E_OUTPUT_DIR:-$PWD/test-results/ci-e2e/artifacts}"
  mkdir -p "$log_dir"
  # 失败时保留一次性容器日志，避免 502/进程重启无法诊断。
  docker compose -f docker-compose.yml logs --no-color --tail=1000 app db \
    > "$log_dir/containers.log" 2>&1 || true
  docker compose -f docker-compose.yml down -v --remove-orphans || true
  rm -rf "$CI_ENV_DIR"
}
trap cleanup EXIT

cat > "$BACKEND_ENV_FILE" <<'ENVEOF'
DEBUG=true
DB_HOST=db
DB_PORT=5432
DB_NAME=mudasky
DB_USER=mudasky
DB_PASSWORD=ci_test_password
INTERNAL_SECRET=ci_internal_secret
SMS_ACCESS_KEY_ID=
SMS_ACCESS_KEY_SECRET=
SMS_SIGN_NAME=CI
SMS_TEMPLATE_CODE=CI
SMS_REGION=cn-hangzhou
MAX_UPLOAD_SIZE_MB=20
DEFAULT_STORAGE_QUOTA_MB=200
SEED_USER_1_USERNAME=ci_admin
SEED_USER_1_PASSWORD=CiAdmin123!
SEED_USER_2_USERNAME=ci_admin2
SEED_USER_2_PASSWORD=CiAdmin123!
SEED_USER_2_PHONE=+86-13800000002
SEED_USER_3_USERNAME=ci_admin3
SEED_USER_3_PASSWORD=CiAdmin123!
SEED_USER_3_PHONE=+86-13800000003
DB_EXTERNAL_PORT=15432
CONTACT_ADDRESS=CI Address
CONTACT_PHONE=13800000000
CONTACT_EMAIL=ci@example.com
CONTACT_WECHAT=ci
CONTACT_REGISTERED_ADDRESS=CI Address
CACHE_MAX_AGE=0
IMAGE_CACHE_MAX_AGE=31536000
MEDIA_ROOT=/media
IMAGE_X_ACCEL_PREFIX=/internal/media/
ENVEOF

cat > "$GATEWAY_ENV_FILE" <<'ENVEOF'
JWT_SECRET=ci_jwt_secret_for_isolated_testing_only
ACCESS_TOKEN_EXPIRE_MINUTES=15
REFRESH_TOKEN_EXPIRE_DAYS=30
INTERNAL_SECRET=ci_internal_secret
ENVEOF

cat > "$DB_ENV_FILE" <<'ENVEOF'
POSTGRES_DB=mudasky
POSTGRES_USER=mudasky
POSTGRES_PASSWORD=ci_test_password
ENVEOF

# 构建产物同时作为部署镜像检查：无 Node 运行时且网关配置有效。
docker compose -f docker-compose.yml build app db
docker run --rm ghcr.io/whw23/mudasky-app:latest sh -c \
  'openresty -t && test ! -x /usr/local/bin/node'
docker compose -f docker-compose.yml up -d

for attempt in $(seq 1 60); do
  if curl -fsS "$BASE_URL/api/health" >/dev/null; then
    break
  fi
  if [ "$attempt" -eq 60 ]; then
    docker compose -f docker-compose.yml ps
    docker compose -f docker-compose.yml logs --tail=200
    exit 1
  fi
  sleep 2
done

if command -v uv >/dev/null 2>&1; then
  uv run --project backend/api --extra dev python -m pytest backend/api/tests/e2e -q
else
  PYTHONPATH=backend/shared:backend/api \
    backend/.venv/bin/python -m pytest backend/api/tests/e2e -q
fi
pnpm --prefix frontend exec playwright test --config e2e/playwright.config.ts
