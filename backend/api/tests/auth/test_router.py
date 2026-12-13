"""认证路由集成测试。

覆盖短信验证码发送、注册、登录、令牌续签等端点。
"""

from datetime import datetime, timezone
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from app.db.user.models import User


def _make_user(**kwargs) -> MagicMock:
    """创建模拟用户对象。"""
    user = MagicMock(spec=User)
    user.id = kwargs.get("id", "user-001")
    user.phone = kwargs.get("phone", "+86-13800138000")
    user.username = kwargs.get("username", "testuser")
    user.is_active = kwargs.get("is_active", True)
    user.two_factor_enabled = kwargs.get(
        "two_factor_enabled", False
    )
    user.two_factor_method = kwargs.get(
        "two_factor_method", None
    )
    user.totp_secret = kwargs.get("totp_secret", None)
    user.role_id = kwargs.get("role_id", None)
    user.storage_quota = kwargs.get("storage_quota", 104857600)
    user.created_at = kwargs.get(
        "created_at", datetime.now(timezone.utc)
    )
    user.updated_at = kwargs.get("updated_at", None)
    return user


def _make_user_response() -> dict:
    """构建用户响应数据。"""
    return {
        "id": "user-001",
        "phone": "+86-13800138000",
        "username": "testuser",
        "is_active": True,
        "permissions": [],
        "role_id": None,
        "role_name": None,
        "two_factor_enabled": False,
        "two_factor_method": None,
        "storage_quota": 104857600,
        "created_at": "2025-01-01T00:00:00Z",
        "updated_at": None,
    }


class TestGetPublicKey:
    """获取 RSA 公钥端点测试。"""

    async def test_get_public_key_success(self, client):
        """获取公钥返回 200。"""
        with patch(
            "api.auth.router.get_public_key_pem",
            return_value="-----BEGIN PUBLIC KEY-----\nfake\n-----END PUBLIC KEY-----",
        ), patch(
            "api.auth.router.generate_nonce",
            return_value="test-nonce",
        ):
            resp = await client.get("/auth/public-key")
        assert resp.status_code == 200
        data = resp.json()
        assert "public_key" in data
        assert "nonce" in data
        assert data["nonce"] == "test-nonce"

    async def test_get_public_key_has_pem(self, client):
        """公钥包含 PEM 格式内容。"""
        with patch(
            "api.auth.router.get_public_key_pem",
            return_value="PEM_CONTENT",
        ), patch(
            "api.auth.router.generate_nonce",
            return_value="nonce-2",
        ):
            resp = await client.get("/auth/public-key")
        assert resp.status_code == 200
        assert resp.json()["public_key"] == "PEM_CONTENT"


class TestSendSmsCode:
    """短信验证码发送端点测试。"""

    @pytest.fixture(autouse=True)
    def _patch_service(self):
        """模拟 AuthService。"""
        with patch(
            "api.auth.router.AuthService"
        ) as mock_cls:
            self.mock_svc = AsyncMock()
            mock_cls.return_value = self.mock_svc
            yield

    async def test_send_sms_code_success(self, client):
        """发送验证码成功返回 200。"""
        self.mock_svc.send_code.return_value = "123456"
        resp = await client.post(
            "/auth/sms-code",
            json={"phone": "+86-13800138000"},
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data["message"] == "验证码已发送"

    async def test_send_sms_code_invalid_phone(self, client):
        """手机号格式无效返回 422。"""
        resp = await client.post(
            "/auth/sms-code",
            json={"phone": "invalid"},
        )
        assert resp.status_code == 422

    async def test_send_sms_code_missing_phone(self, client):
        """缺少手机号返回 422。"""
        resp = await client.post(
            "/auth/sms-code", json={}
        )
        assert resp.status_code == 422


class TestRegister:
    """用户注册端点测试。"""

    @pytest.fixture(autouse=True)
    def _patch_service(self):
        with patch("api.auth.router.AuthService") as mock_cls:
            self.mock_svc = AsyncMock()
            mock_cls.return_value = self.mock_svc
            yield

    async def test_register_success(self, client):
        """注册成功返回用户信息，由网关注入认证 Cookie。"""
        user = _make_user()
        self.mock_svc.register.return_value = user
        self.mock_svc.build_user_response.return_value = _make_user_response()
        resp = await client.post(
            "/auth/register",
            json={
                "phone": "+86-13800138000",
                "code": "123456",
                "username": "testuser",
                "encrypted_password": "encrypted",
                "nonce": "nonce",
            },
        )
        assert resp.status_code == 200
        assert resp.json()["user"]["id"] == "user-001"
        self.mock_svc.register.assert_awaited_once_with(
            phone="+86-13800138000",
            code="123456",
            username="testuser",
            encrypted_password="encrypted",
            nonce="nonce",
        )

    async def test_register_without_optional_fields(self, client):
        """用户名和密码可省略。"""
        self.mock_svc.register.return_value = _make_user()
        self.mock_svc.build_user_response.return_value = _make_user_response()
        resp = await client.post(
            "/auth/register",
            json={"phone": "+86-13800138000", "code": "123456"},
        )
        assert resp.status_code == 200

    async def test_register_invalid_phone(self, client):
        resp = await client.post(
            "/auth/register",
            json={"phone": "invalid", "code": "123456"},
        )
        assert resp.status_code == 422


class TestLogin:
    """登录端点测试。"""

    @pytest.fixture(autouse=True)
    def _patch_service(self):
        """模拟 AuthService。"""
        with patch(
            "api.auth.router.AuthService"
        ) as mock_cls:
            self.mock_svc = AsyncMock()
            mock_cls.return_value = self.mock_svc
            yield

    async def test_login_with_phone_code(self, client):
        """手机号+验证码登录成功返回 200。"""
        user = _make_user()
        self.mock_svc.login.return_value = (user, None)
        self.mock_svc.build_user_response.return_value = (
            _make_user_response()
        )
        resp = await client.post(
            "/auth/login",
            json={
                "phone": "+86-13800138000",
                "code": "123456",
            },
        )
        assert resp.status_code == 200
        data = resp.json()
        assert "user" in data

    async def test_login_with_username_password(
        self, client
    ):
        """用户名+密码登录成功返回 200。"""
        user = _make_user()
        self.mock_svc.login.return_value = (user, None)
        self.mock_svc.build_user_response.return_value = (
            _make_user_response()
        )
        resp = await client.post(
            "/auth/login",
            json={
                "username": "testuser",
                "encrypted_password": "enc_data",
                "nonce": "test_nonce",
            },
        )
        assert resp.status_code == 200

    async def test_login_2fa_required(self, client):
        """二步验证启用时返回 2fa_required 步骤。"""
        user = _make_user(
            two_factor_enabled=True,
            totp_secret="secret",
        )
        self.mock_svc.login.return_value = (
            user,
            "2fa_required",
        )
        self.mock_svc.build_user_response.return_value = (
            _make_user_response()
        )
        resp = await client.post(
            "/auth/login",
            json={
                "username": "testuser",
                "encrypted_password": "enc_data",
                "nonce": "test_nonce",
            },
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data["step"] == "2fa_required"
        assert data["two_fa_methods"] is not None

    async def test_login_2fa_no_totp(self, client):
        """二步验证启用但无 TOTP 时 has_totp 为 False。"""
        user = _make_user(
            two_factor_enabled=True,
            totp_secret=None,
        )
        self.mock_svc.login.return_value = (
            user,
            "2fa_required",
        )
        self.mock_svc.build_user_response.return_value = (
            _make_user_response()
        )
        resp = await client.post(
            "/auth/login",
            json={
                "phone": "+86-13800138000",
                "encrypted_password": "enc_data",
                "nonce": "test_nonce",
            },
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data["two_fa_methods"]["has_totp"] is False
        assert data["two_fa_methods"]["has_phone"] is True

    async def test_login_unauthorized(self, client):
        """凭证错误返回 401。"""
        from app.core.exceptions import UnauthorizedException

        self.mock_svc.login.side_effect = (
            UnauthorizedException(message="密码错误")
        )
        resp = await client.post(
            "/auth/login",
            json={
                "username": "testuser",
                "encrypted_password": "enc_data",
                "nonce": "test_nonce",
            },
        )
        assert resp.status_code == 401


class TestLogout:
    """登出端点测试。"""

    @pytest.fixture(autouse=True)
    def _patch_service(self):
        """模拟 AuthService。"""
        with patch(
            "api.auth.router.AuthService"
        ) as mock_cls:
            self.mock_svc = AsyncMock()
            mock_cls.return_value = self.mock_svc
            yield

    async def test_logout_with_token(self, client):
        """带 token hash 登出成功。"""
        self.mock_svc.logout_current_device.return_value = None
        resp = await client.post(
            "/auth/logout",
            headers={
                "X-Refresh-Token-Hash": "valid-hash"
            },
        )
        assert resp.status_code == 200
        assert resp.json()["message"] == "已退出登录"
        self.mock_svc.logout_current_device.assert_awaited_once_with(
            "valid-hash"
        )

    async def test_logout_without_token(self, client):
        """无 token hash 登出也返回 200。"""
        resp = await client.post("/auth/logout")
        assert resp.status_code == 200
        assert resp.json()["message"] == "已退出登录"


class TestRefreshTokenHash:
    """保存 refresh token hash 端点测试。"""

    @pytest.fixture(autouse=True)
    def _patch_service(self):
        """模拟 AuthService 和内部密钥。"""
        with patch(
            "api.auth.router.AuthService"
        ) as mock_cls, patch(
            "app.core.config.settings"
        ) as mock_settings:
            mock_settings.INTERNAL_SECRET = "x"
            self.mock_svc = AsyncMock()
            mock_cls.return_value = self.mock_svc
            yield

    async def test_save_token_hash_valid_secret(
        self, client
    ):
        """有效内部密钥保存成功。"""
        self.mock_svc.save_refresh_token_hash.return_value = (
            None
        )
        resp = await client.post(
            "/auth/refresh-token-hash",
            json={
                "user_id": "user-001",
                "token_hash": "abc123",
            },
            headers={"X-Internal-Secret": "x"},
        )
        assert resp.status_code == 200

    async def test_save_token_hash_invalid_secret(
        self, client
    ):
        """无效内部密钥返回 403。"""
        resp = await client.post(
            "/auth/refresh-token-hash",
            json={
                "user_id": "user-001",
                "token_hash": "abc123",
            },
            headers={"X-Internal-Secret": "wrong"},
        )
        assert resp.status_code == 403


class TestRefresh:
    """令牌续签端点测试。"""

    @pytest.fixture(autouse=True)
    def _patch_service(self):
        """模拟 AuthService。"""
        with patch(
            "api.auth.router.AuthService"
        ) as mock_cls:
            self.mock_svc = AsyncMock()
            mock_cls.return_value = self.mock_svc
            yield

    async def test_refresh_success(self, client):
        """令牌续签成功返回 200。"""
        user = _make_user()
        self.mock_svc.refresh.return_value = user
        self.mock_svc.build_user_response.return_value = (
            _make_user_response()
        )
        resp = await client.post(
            "/auth/refresh",
            headers={
                "X-Refresh-Token-Hash": "valid-hash"
            },
        )
        assert resp.status_code == 200

    async def test_refresh_missing_header(self, client):
        """缺少 token hash 头返回 422。"""
        resp = await client.post("/auth/refresh")
        assert resp.status_code == 422

    async def test_refresh_invalid_token(self, client):
        """无效刷新令牌返回 401。"""
        from app.core.exceptions import UnauthorizedException

        self.mock_svc.refresh.side_effect = (
            UnauthorizedException(
                message="刷新令牌无效",
                code="REFRESH_TOKEN_INVALID",
            )
        )
        resp = await client.post(
            "/auth/refresh",
            headers={
                "X-Refresh-Token-Hash": "bad-hash"
            },
        )
        assert resp.status_code == 401

    async def test_refresh_expired_token(self, client):
        """已过期刷新令牌返回 401。"""
        from app.core.exceptions import UnauthorizedException

        self.mock_svc.refresh.side_effect = (
            UnauthorizedException(
                message="刷新令牌已过期",
                code="REFRESH_TOKEN_EXPIRED",
            )
        )
        resp = await client.post(
            "/auth/refresh",
            headers={
                "X-Refresh-Token-Hash": "expired"
            },
        )
        assert resp.status_code == 401


class TestSendSmsRateLimit:
    """短信发送限流测试。"""

    @pytest.fixture(autouse=True)
    def _patch_service(self):
        """模拟 AuthService。"""
        with patch(
            "api.auth.router.AuthService"
        ) as mock_cls:
            self.mock_svc = AsyncMock()
            mock_cls.return_value = self.mock_svc
            yield

    async def test_send_sms_rate_limit(self, client):
        """发送频率超限返回 429。"""
        from app.core.exceptions import (
            TooManyRequestsException,
        )

        self.mock_svc.send_code.side_effect = (
            TooManyRequestsException(
                message="验证码发送过于频繁",
                code="SMS_CODE_TOO_FREQUENT",
            )
        )
        resp = await client.post(
            "/auth/sms-code",
            json={"phone": "+86-13800138000"},
        )
        assert resp.status_code == 429


class TestLoginExtended:
    """登录端点扩展测试。"""

    @pytest.fixture(autouse=True)
    def _patch_service(self):
        """模拟 AuthService。"""
        with patch(
            "api.auth.router.AuthService"
        ) as mock_cls:
            self.mock_svc = AsyncMock()
            mock_cls.return_value = self.mock_svc
            yield

    async def test_login_phone_password(self, client):
        """手机号+密码登录成功返回 200。"""
        user = _make_user()
        self.mock_svc.login.return_value = (user, None)
        self.mock_svc.build_user_response.return_value = (
            _make_user_response()
        )
        resp = await client.post(
            "/auth/login",
            json={
                "phone": "+86-13800138000",
                "encrypted_password": "enc_data",
                "nonce": "test_nonce",
            },
        )
        assert resp.status_code == 200
        data = resp.json()
        assert "user" in data
        assert data["step"] is None

    async def test_login_missing_credentials(self, client):
        """空请求体（无凭据）返回 401。"""
        from app.core.exceptions import UnauthorizedException

        self.mock_svc.login.side_effect = (
            UnauthorizedException(
                message="请提供有效的登录凭据",
                code="INVALID_CREDENTIALS",
            )
        )
        resp = await client.post(
            "/auth/login", json={}
        )
        assert resp.status_code == 401

    async def test_login_2fa_sms(self, client):
        """登录需要短信二步验证时返回 2fa_required。"""
        user = _make_user(
            two_factor_enabled=True,
            totp_secret=None,
        )
        self.mock_svc.login.return_value = (
            user,
            "2fa_required",
        )
        self.mock_svc.build_user_response.return_value = (
            _make_user_response()
        )
        resp = await client.post(
            "/auth/login",
            json={
                "phone": "+86-13800138000",
                "encrypted_password": "enc_data",
                "nonce": "test_nonce",
            },
        )
        assert resp.status_code == 200
        data = resp.json()
        assert data["step"] == "2fa_required"
        assert data["two_fa_methods"]["has_totp"] is False
        assert data["two_fa_methods"]["has_phone"] is True
