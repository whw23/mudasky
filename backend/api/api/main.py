"""FastAPI 应用入口。

根应用挂载 API 子应用到 /api 前缀。
开发环境下 Swagger UI 支持通过 Authorize 按钮设置网关注入的请求头。
"""

import logging
from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI, Request

# RBAC 模型需在其他领域模块之前导入，确保关系映射正确注册
from app.db.rbac.models import Role  # noqa: F401
import app.db.config.models  # noqa: F401

from app.core.config import settings
from app.core.exceptions import register_exception_handlers
from app.core.logging import setup_logging

from .auth import router as auth_router
from .core.permission_tree import build_permission_tree
from .public import router as public_router
from .admin import router as admin_router
from .portal import router as portal_router

setup_logging()

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """应用生命周期管理。"""
    # 权限树在 api 子应用上缓存（路由注册完成后生成）
    api.state.permission_tree = build_permission_tree(api)
    yield


# 根应用
app = FastAPI(title="mudasky", version="0.1.0", docs_url=None, lifespan=lifespan)

# API 子应用（生产环境关闭 docs）
api = FastAPI(
    title="mudasky API",
    version="0.1.0",
    docs_url="/docs" if settings.DEBUG else None,
    redoc_url="/redoc" if settings.DEBUG else None,
    openapi_url="/openapi.json" if settings.DEBUG else None,
)
register_exception_handlers(api)

if settings.DEBUG:

    def custom_openapi() -> dict[str, Any]:
        """自定义 OpenAPI schema，添加网关请求头认证方案。"""
        if api.openapi_schema:
            return api.openapi_schema
        from fastapi.openapi.utils import get_openapi

        schema = get_openapi(
            title=api.title,
            version=api.version,
            routes=api.routes,
        )
        schema["components"]["securitySchemes"] = {
            "X-User-Id": {
                "type": "apiKey",
                "in": "header",
                "name": "X-User-Id",
                "description": "用户 ID（网关注入，开发调试用）",
            },
            "X-User-Permissions": {
                "type": "apiKey",
                "in": "header",
                "name": "X-User-Permissions",
                "description": "用户权限列表，逗号分隔（网关注入，开发调试用）",
            },
            "X-User-Type": {
                "type": "apiKey",
                "in": "header",
                "name": "X-User-Type",
                "description": "用户类型：student / staff（网关注入，开发调试用）",
            },
            "X-Is-Superuser": {
                "type": "apiKey",
                "in": "header",
                "name": "X-Is-Superuser",
                "description": "是否超级管理员：true / false（网关注入，开发调试用）",
            },
        }
        schema["security"] = [
            {
                "X-User-Id": [],
                "X-User-Permissions": [],
                "X-User-Type": [],
                "X-Is-Superuser": [],
            }
        ]
        api.openapi_schema = schema
        return schema

    api.openapi = custom_openapi

# 挂载面板路由
api.include_router(auth_router)
api.include_router(public_router)
api.include_router(admin_router)
api.include_router(portal_router)


@api.get("/health", summary="健康检查")
async def api_health_check() -> dict:
    """API 健康检查端点。"""
    import os
    return {"status": "ok", "version": os.environ.get("BUILD_VERSION", "dev")}


@api.get("/meta/routes", summary="获取所有注册路由")
async def list_routes(request: Request) -> list[dict]:
    """返回所有注册的 API 路由（仅 internal_secret 可访问）。"""
    from app.core.config import settings
    from app.core.exceptions import ForbiddenException

    secret = request.cookies.get("internal_secret", "")
    if not settings.INTERNAL_SECRET or secret != settings.INTERNAL_SECRET:
        raise ForbiddenException(
            message="内部接口禁止外部访问",
            code="INTERNAL_API_FORBIDDEN",
        )

    # FastAPI 新版会以 _IncludedRouter 表示 include_router 注册的路由，
    # 直接遍历 api.routes 会漏掉业务端点；公开 OpenAPI 生成器会展开它们。
    from fastapi.openapi.utils import get_openapi

    schema = get_openapi(
        title=api.title,
        version=api.version,
        routes=api.routes,
    )
    routes = []
    for path, path_item in schema["paths"].items():
        for method in ("GET", "POST"):
            if method.lower() in path_item:
                routes.append({"method": method, "path": path})
    return routes


@api.get("/version", summary="版本信息")
async def api_version() -> dict:
    """返回 API 和数据库的构建版本。"""
    import os

    from sqlalchemy import text

    from app.db import async_session_factory

    db_version = "unknown"
    try:
        async with async_session_factory() as session:
            row = await session.execute(
                text("SELECT current_setting('app.build_version')")
            )
            db_version = row.scalar() or "unknown"
    except Exception:
        pass

    return {
        "version": os.environ.get("BUILD_VERSION", "dev"),
        "db_version": db_version,
    }


# 挂载子应用
app.mount("/api", api)
