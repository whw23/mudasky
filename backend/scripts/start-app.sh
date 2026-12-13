#!/bin/bash
# 一体化生产容器：初始化数据后，由 supervisord 接管 API 与 OpenResty。
set -e

cd /app
echo "初始化系统数据..."
python -m scripts.init
mkdir -p /media

echo "启动 FastAPI 与 OpenResty..."
exec supervisord -c /etc/supervisor/supervisord.conf
