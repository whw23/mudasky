#!/bin/bash
# 部署前数据库备份。仅读取数据库，失败时必须中止部署。
set -euo pipefail
umask 077

COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.yml}"
BACKUP_DIR="${BACKUP_DIR:-backups}"
BUILD_TAG="${BUILD_TAG:-manual}"
mkdir -p "$BACKUP_DIR"

RUNNING_SERVICES=$(docker compose -f "$COMPOSE_FILE" ps --status running --services)
if ! grep -qx db <<< "$RUNNING_SERVICES"; then
  echo "没有正在运行的既有数据库，首次部署无需备份。"
  exit 0
fi

STAMP=$(date +%Y%m%d-%H%M%S)
BACKUP_FILE="$BACKUP_DIR/pre-deploy-${STAMP}-${BUILD_TAG}.dump"
TEMP_FILE="$BACKUP_FILE.tmp"
trap 'rm -f "$TEMP_FILE"' EXIT

# 凭据只存在于 db 容器环境中，不写入命令行或日志。
docker compose -f "$COMPOSE_FILE" exec -T db sh -c \
  'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' \
  < /dev/null > "$TEMP_FILE"

test -s "$TEMP_FILE"
docker compose -f "$COMPOSE_FILE" exec -T db pg_restore --list \
  < "$TEMP_FILE" > /dev/null

mv "$TEMP_FILE" "$BACKUP_FILE"
trap - EXIT
echo "数据库备份及归档校验完成: $BACKUP_FILE"
