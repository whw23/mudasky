"""图片公开路由单元测试。"""

import hashlib
from unittest.mock import AsyncMock, patch

import pytest

from app.core.exceptions import NotFoundException


class TestGetImage:
    """获取图片端点测试。"""

    @pytest.fixture(autouse=True)
    def _patch_service(self):
        with patch("api.public.image.router.ImageService") as mock_cls:
            self.mock_svc = AsyncMock()
            mock_cls.return_value = self.mock_svc
            yield

    async def test_get_image_success(self, client):
        """原图返回正确内容、ETag 和不可变缓存头。"""
        self.mock_svc.get_image.return_value = (
            b"\x89PNG\r\n\x1a\n",
            "image/png",
        )
        resp = await client.get("/public/images/detail?id=img-1")
        assert resp.status_code == 200
        assert resp.headers["content-type"] == "image/png"
        assert resp.content == b"\x89PNG\r\n\x1a\n"
        assert resp.headers["etag"]
        assert "immutable" in resp.headers["cache-control"]

    async def test_get_image_success_jpeg(self, client):
        self.mock_svc.get_image.return_value = (b"\xff\xd8\xff", "image/jpeg")
        resp = await client.get("/public/images/detail?id=img-2")
        assert resp.status_code == 200
        assert resp.headers["content-type"] == "image/jpeg"
        assert resp.content == b"\xff\xd8\xff"

    async def test_get_image_not_found(self, client):
        self.mock_svc.get_image.side_effect = NotFoundException(
            message="图片不存在", code="IMAGE_NOT_FOUND"
        )
        resp = await client.get("/public/images/detail?id=nonexistent")
        assert resp.status_code == 404

    async def test_get_image_missing_id(self, client):
        resp = await client.get("/public/images/detail")
        assert resp.status_code == 422

    async def test_get_image_etag_cache_hit(self, client):
        """缓存命中在读取数据库前直接返回 304。"""
        etag_seed = "img:img-cache:original"
        etag = f'"{hashlib.md5(etag_seed.encode()).hexdigest()}"'
        resp = await client.get(
            "/public/images/detail?id=img-cache",
            headers={"If-None-Match": etag},
        )
        assert resp.status_code == 304
        self.mock_svc.get_image.assert_not_called()

    async def test_get_image_etag_mismatch(self, client):
        self.mock_svc.get_image.return_value = (
            b"\x89PNG\r\n\x1a\n",
            "image/png",
        )
        resp = await client.get(
            "/public/images/detail?id=img-1",
            headers={"If-None-Match": '"wrong-etag"'},
        )
        assert resp.status_code == 200

    async def test_get_image_variant(self, client):
        """公开变体参数传递给 Service 并返回 WebP。"""
        self.mock_svc.get_image.return_value = (b"webp", "image/webp")
        resp = await client.get("/public/images/detail?id=img-1&variant=card")
        assert resp.status_code == 200
        assert resp.headers["content-type"] == "image/webp"
        self.mock_svc.get_image.assert_awaited_once_with("img-1", "card")

    async def test_get_image_invalid_variant(self, client):
        resp = await client.get("/public/images/detail?id=img-1&variant=huge")
        assert resp.status_code == 422

    async def test_get_image_x_accel(self, client, tmp_path):
        """配置媒体目录后由 OpenResty 接管文件发送。"""
        path = tmp_path / "images" / "img-1" / "card.webp"
        self.mock_svc.get_image_file.return_value = (path, "image/webp")
        with (
            patch("api.public.image.router.settings.MEDIA_ROOT", str(tmp_path)),
            patch(
                "api.public.image.router.settings.IMAGE_X_ACCEL_PREFIX",
                "/internal/media/",
            ),
        ):
            resp = await client.get(
                "/public/images/detail?id=img-1&variant=card"
            )
        assert resp.status_code == 200
        assert resp.headers["x-accel-redirect"] == (
            "/internal/media/images/img-1/card.webp"
        )
        assert resp.content == b""
