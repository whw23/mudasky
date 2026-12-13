"""公开图片读取接口。"""

from pathlib import Path
from typing import Literal

from fastapi import APIRouter, Header, Response

from api.core.cache import set_cache_headers
from api.core.dependencies import DbSession
from app.core.config import settings

from .service import ImageService

router = APIRouter(prefix="/images", tags=["images"])
ImageVariant = Literal["original", "thumb", "card", "banner"]


@router.get(
    "/detail",
    summary="获取图片",
    responses={200: {"content": {"image/*": {}}}},
)
async def get_image(
    id: str,
    session: DbSession,
    response: Response,
    variant: ImageVariant = "original",
    if_none_match: str | None = Header(None),
) -> Response:
    """根据 ID 获取图片，支持预生成尺寸和长期不可变缓存。"""
    # 图片记录不会被原地更新；替换图片会生成新 ID，因此可安全使用 immutable。
    etag_seed = f"img:{id}:{variant}"
    set_cache_headers(
        response, etag_seed, if_none_match, settings.IMAGE_CACHE_MAX_AGE
    )
    response.headers["Cache-Control"] = (
        f"public, max-age={settings.IMAGE_CACHE_MAX_AGE}, immutable"
    )
    headers = dict(response.headers)
    if response.status_code == 304:
        return response

    svc = ImageService(session)
    if settings.IMAGE_X_ACCEL_PREFIX and settings.MEDIA_ROOT:
        try:
            path, mime_type = await svc.get_image_file(id, variant)
            relative = path.relative_to(Path(settings.MEDIA_ROOT)).as_posix()
            headers["X-Accel-Redirect"] = (
                f"{settings.IMAGE_X_ACCEL_PREFIX.rstrip('/')}/{relative}"
            )
            return Response(content=b"", media_type=mime_type, headers=headers)
        except OSError:
            # 媒体目录异常时回退 Python 字节响应，数据库仍是持久化源。
            pass

    file_data, mime_type = await svc.get_image(id, variant)
    return Response(content=file_data, media_type=mime_type, headers=headers)
