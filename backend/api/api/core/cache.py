"""HTTP 缓存工具。

提供 ETag 生成和 304 响应判断。
"""

import hashlib

from fastapi import Response

from app.core.config import settings


def set_cache_headers(
    response: Response,
    etag_seed: str,
    if_none_match: str | None = None,
    max_age: int | None = None,
) -> bool:
    """设置缓存响应头，返回是否命中 304。

    Args:
        response: FastAPI Response 对象
        etag_seed: 用于生成 ETag 的种子字符串
        if_none_match: 客户端传入的 If-None-Match 头

        max_age: 可选的缓存秒数；省略时使用全局 CACHE_MAX_AGE。

    Returns:
        True 表示命中 304（调用方应直接返回 response），
        False 表示未命中（调用方返回正常数据）。
    """
    etag = f'"{hashlib.md5(etag_seed.encode()).hexdigest()}"'

    if if_none_match == etag:
        response.status_code = 304
        return True

    max_age = settings.CACHE_MAX_AGE if max_age is None else max_age
    if max_age > 0:
        response.headers["Cache-Control"] = f"public, max-age={max_age}"
    else:
        response.headers["Cache-Control"] = "no-cache"
    response.headers["ETag"] = etag
    return False
