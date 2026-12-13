"""图片派生媒体文件测试。"""

import io
from pathlib import Path

import pytest
from PIL import Image as PILImage

from app.db.image.models import Image
from app.media.images import (
    delete_image_media,
    ensure_image_variant_file,
    materialize_image,
    render_image_variant,
)


def _image(mime_type: str = "image/webp") -> Image:
    if mime_type == "image/svg+xml":
        data = b"<svg xmlns=\"http://www.w3.org/2000/svg\"/>"
    else:
        output = io.BytesIO()
        PILImage.new("RGB", (2000, 1000), "red").save(output, "WEBP")
        data = output.getvalue()
    return Image(
        id="00000000-0000-0000-0000-000000000001",
        file_data=data,
        filename="source.svg" if mime_type == "image/svg+xml" else "source.webp",
        mime_type=mime_type,
        file_size=len(data),
        file_hash="hash",
    )


def test_thumb_resizes_and_preserves_aspect_ratio():
    data, mime = render_image_variant(_image(), "thumb")
    assert mime == "image/webp"
    with PILImage.open(io.BytesIO(data)) as result:
        assert result.size == (480, 240)


def test_banner_has_bounded_dimensions():
    data, mime = render_image_variant(_image(), "banner")
    assert mime == "image/webp"
    with PILImage.open(io.BytesIO(data)) as result:
        assert result.width <= 1920
        assert result.height <= 1280


def test_svg_variant_falls_back_to_original():
    image = _image("image/svg+xml")
    data, mime = render_image_variant(image, "card")
    assert data == image.file_data
    assert mime == "image/svg+xml"


def test_original_does_not_decode_image():
    image = _image()
    assert render_image_variant(image, "original") == (
        image.file_data,
        image.mime_type,
    )


def test_invalid_variant_is_rejected():
    with pytest.raises(ValueError):
        render_image_variant(_image(), "../../secret")


def test_media_files_are_materialized_and_deleted(tmp_path: Path):
    image = _image()
    materialize_image(image, tmp_path)
    directory = tmp_path / "images" / image.id
    assert (directory / "original.webp").is_file()
    assert (directory / "thumb.webp").is_file()
    assert (directory / "card.webp").is_file()
    assert (directory / "banner.webp").is_file()

    first = ensure_image_variant_file(image, "thumb", tmp_path)
    second = ensure_image_variant_file(image, "thumb", tmp_path)
    assert first == second

    delete_image_media(image.id, tmp_path)
    assert not directory.exists()
