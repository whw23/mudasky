"""公开图片服务。"""

from pathlib import Path

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundException
from app.db.image import repository
from app.db.image.models import Image
from app.media.images import (
    ensure_image_variant_file,
    render_image_variant,
    variant_mime_type,
)


class ImageService:
    """图片读取服务。"""

    def __init__(self, session: AsyncSession) -> None:
        self.session = session

    async def _get_image(self, image_id: str) -> Image:
        image = await repository.get_by_id(self.session, image_id)
        if not image:
            raise NotFoundException(
                message="图片不存在", code="IMAGE_NOT_FOUND"
            )
        return image

    async def get_image(
        self, image_id: str, variant: str = "original"
    ) -> tuple[bytes, str]:
        """获取图片字节；未配置媒体目录时也可直接在内存生成变体。"""
        image = await self._get_image(image_id)
        try:
            path = ensure_image_variant_file(image, variant)
            if path is not None:
                return path.read_bytes(), variant_mime_type(image, variant)
        except OSError:
            # 媒体缓存不可写时仍可直接从数据库原图生成响应。
            pass
        return render_image_variant(image, variant)

    async def get_image_file(
        self, image_id: str, variant: str = "original"
    ) -> tuple[Path, str]:
        """获取媒体文件路径，交由 OpenResty X-Accel-Redirect 发送。"""
        image = await self._get_image(image_id)
        path = ensure_image_variant_file(image, variant)
        if path is None:
            raise RuntimeError("MEDIA_ROOT 未配置")
        return path, variant_mime_type(image, variant)
