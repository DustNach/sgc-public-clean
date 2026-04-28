from django.contrib.auth.models import User
from django.test import TestCase
from rest_framework import status
from rest_framework.test import APITestCase, APIRequestFactory

from accounts.permissions import IsAdminOrReadOnly


class RutLoginViewTests(APITestCase):
    """Tests para el endpoint de login por RUT (/api/v1/auth/login/)."""

    def setUp(self) -> None:
        self.password = "testpass123"
        # El username en Django es el RUT normalizado que usa el backend
        self.normalized_rut = "11111111-1"
        self.user = User.objects.create_user(
            username=self.normalized_rut,
            password=self.password,
            is_staff=True,
            is_superuser=True,
        )
        self.url = "/api/v1/auth/login/"

    def test_login_success_returns_tokens_and_admin_role(self) -> None:
        """Login correcto devuelve access/refresh y role=ADMIN."""

        payload = {
            "rut_usuario": self.normalized_rut,
            "password": self.password,
        }

        response = self.client.post(self.url, payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)
        self.assertEqual(response.data.get("rut_usuario"), self.normalized_rut)
        self.assertEqual(response.data.get("role"), "ADMIN")

    def test_login_fails_with_wrong_password(self) -> None:
        """Contraseña incorrecta devuelve 401 y mensaje de error estándar."""

        payload = {
            "rut_usuario": self.normalized_rut,
            "password": "wrong-password",
        }

        response = self.client.post(self.url, payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(response.data.get("detail"), "RUT o contraseña incorrectos.")

    def test_login_fails_with_unknown_user(self) -> None:
        """RUT no existente devuelve 401."""

        payload = {
            "rut_usuario": "22222222-2",
            "password": "some-pass",
        }

        response = self.client.post(self.url, payload, format="json")

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(response.data.get("detail"), "RUT o contraseña incorrectos.")


class IsAdminOrReadOnlyTests(TestCase):
    """Tests unitarios para la clase de permiso IsAdminOrReadOnly."""

    class _DummyUser:
        def __init__(self, is_authenticated: bool) -> None:
            self.is_authenticated = is_authenticated

    def setUp(self) -> None:
        self.factory = APIRequestFactory()
        self.permission = IsAdminOrReadOnly()

    def _build_request(self, method: str, is_authenticated: bool, auth_token) -> object:
        req = getattr(self.factory, method.lower())("/dummy/")
        req.user = self._DummyUser(is_authenticated=is_authenticated)
        req.auth = auth_token
        return req

    def test_safe_method_allows_any_authenticated_user(self) -> None:
        """GET debe permitirse a cualquier usuario autenticado, sin importar el rol."""

        request = self._build_request("GET", True, auth_token=None)
        self.assertTrue(self.permission.has_permission(request, view=None))

    def test_post_denied_for_non_admin_role(self) -> None:
        """POST debe ser denegado si el claim role != ADMIN."""

        request = self._build_request("POST", True, auth_token={"role": "EMPRESA"})
        self.assertFalse(self.permission.has_permission(request, view=None))

    def test_post_allowed_for_admin_role(self) -> None:
        """POST debe ser permitido cuando el claim role es ADMIN."""

        request = self._build_request("POST", True, auth_token={"role": "ADMIN"})
        self.assertTrue(self.permission.has_permission(request, view=None))

    def test_anonymous_user_is_denied(self) -> None:
        """Un usuario no autenticado no tiene permiso, incluso para GET."""

        request = self._build_request("GET", False, auth_token=None)
        self.assertFalse(self.permission.has_permission(request, view=None))
