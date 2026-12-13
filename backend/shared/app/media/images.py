"""图片尺寸变体与本地媒体缓存。

PostgreSQL 中的 Image.file_data 是持久化源；此模块生成的文件可随时重建。
"""

from __future__ import annotations

import io
import os
import shutil
from pathlib import Path
from typing import Literal

from PIL import Image as PILImage

from app.core.config import settings
from app.db.image.models import Image

ImageVariant = Literal["original", "thumb", "card", "banner"]
IMAGE_VARIANTS: tuple[ImageVariant, ...] = ("original", "thumb", "card", "banner")

# variant: (最大宽度, 最大高度, WebP 质量)
_VARIANT_SPECS = {
    "thumb": (480, 480, 78),
    "card": (960, 960, 80),
    "banner": (1920, 1280, 82),
}
_RASTER_MIME_TYPES = {"image/png", "image/jpeg", "image/gif", "image/webp"}
_EXTENSION_BY_MIME = {
    "image/png": ".png",
    "image/jpeg": ".jpg",
    "image/gif": ".gif",
    "image/webp": ".webp",
    "image/svg+xml": ".svg",
    "application/pdf": ".pdf",
}


def validate_variant(variant: str) -> ImageVariant:
    """校验公开变体名称，避免任意路径或处理参数。"""
    if variant not in IMAGE_VARIANTS:
        raise ValueError(f"不支持的图片变体: {variant}")
    return variant  # type: ignore[return-value]


def variant_mime_type(image: Image, variant: str) -> str:
    """SVG/PDF 始终回退原格式，位图派生图统一为 WebP。"""
    variant = validate_variant(variant)
    if variant == "original" or image.mime_type not in _RASTER_MIME_TYPES:
        return image.mime_type
    return "image/webp"


def variant_filename(image: Image, variant: str) -> str:
    """返回带正确扩展名的安全文件名，供 Nginx 推断 MIME。"""
    mime_type = variant_mime_type(image, variant)
    return f"{variant}{_EXTENSION_BY_MIME.get(mime_type, '.bin')}"


def render_image_variant(image: Image, variant: str) -> tuple[bytes, str]:
    """从数据库原图生成指定变体，返回二进制和 MIME。"""
    variant = validate_variant(variant)
    mime_type = variant_mime_type(image, variant)
    if variant == "original" or image.mime_type not in _RASTER_MIME_TYPES:
        return image.file_data, image.mime_type

    max_width, max_height, quality = _VARIANT_SPECS[variant]
    with PILImage.open(io.BytesIO(image.file_data)) as source:
        # 已上传的 GIF 会在 Repository 转为静态 WebP；这里只处理单帧位图。
        if source.mode not in ("RGB", "RGBA"):
            source = source.convert(
                "RGBA" if source.info.get("transparency") else "RGB"
            )
        source.thumbnail((max_width, max_height), PILImage.Resampling.LANCZOS)
        output = io.BytesIO()
        source.save(output, format="WEBP", quality=quality, method=6)
        return output.getvalue(), "image/webp"


def ensure_image_variant_file(
    image: Image,
    variant: str,
    root: str | Path | None = None,
) -> Path | None:
    """确保媒体变体存在；未配置 MEDIA_ROOT 时返回 None。"""
    variant = validate_variant(variant)
    media_root = Path(root or settings.MEDIA_ROOT)
    if not str(media_root) or str(media_root) == ".":
        return None

    directory = media_root / "images" / image.id
    path = directory / variant_filename(image, variant)
    if path.is_file():
        return path

    data, _ = render_image_variant(image, variant)
    directory.mkdir(parents=True, exist_ok=True)
    # 原子替换，避免并发请求读到写了一半的文件。
    temporary = directory / f".{path.name}.{os.getpid()}.tmp"
    try:
        temporary.write_bytes(data)
        os.replace(temporary, path)
    finally:
        temporary.unlink(missing_ok=True)
    return path


def materialize_image(image: Image, root: str | Path | None = None) -> None:
    """预生成所有公开变体；已有文件不会被重复编码。"""
    for variant in IMAGE_VARIANTS:
        ensure_image_variant_file(image, variant, root)


def delete_image_media(image_id: str, root: str | Path | None = None) -> None:
    """删除可重建的派生媒体目录。"""
    media_root = Path(root or settings.MEDIA_ROOT)
    if not str(media_root) or str(media_root) == ".":
        return
    shutil.rmtree(media_root / "images" / image_id, ignore_errors=True)
