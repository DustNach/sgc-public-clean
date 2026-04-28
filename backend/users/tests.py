from django.contrib.auth.models import User
from rest_framework import status
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken


class LegacyUsuarioListCreateViewTests(APITestCase):
    """Tests básicos para /usuarios/ (listado y creación).

    Nos enfocamos en:
    - Requerir autenticación para listar y crear.
    - Requerir rol ADMIN para crear.
    - Validar el parámetro id_tipo_usuario sin depender de tablas legacy.
    """

    def setUp(self) -> None:
        # Usuario ADMIN para generar un JWT válido sin tocar tablas legacy.
        self.password = "adminpass123"
        self.admin_rut = "99999999-9"
        self.admin_user = User.objects.create_user(
            username=self.admin_rut,
            password=self.password,
            is_staff=True,
            is_superuser=True,
        )

        refresh = RefreshToken.for_user(self.admin_user)
        refresh["rut_usuario"] = self.admin_rut
        refresh["role"] = "ADMIN"

        access = refresh.access_token
        access["rut_usuario"] = self.admin_rut
        access["role"] = "ADMIN"

        self.access = str(access)
        self.auth_headers = {"HTTP_AUTHORIZATION": f"Bearer {self.access}"}
        self.url = "/api/v1/usuarios/"

    def test_get_requires_authentication(self) -> None:
        """Sin JWT, el endpoint debe responder 401/403."""

        response = self.client.get(self.url)
        self.assertIn(
            response.status_code,
            {status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN},
        )

    def test_post_requires_authentication(self) -> None:
        """Sin JWT, no se permite crear usuarios legacy."""

        payload = {
            "rut_usuario": "11.111.111-1",
            "contrasena": "dummy-pass",
            "nombres": "Juan",
            "apellidos": "Pérez",
            "telefono": "",
            "correo": "juan@example.com",
            "id_tipo_usuario": 3,
        }
        response = self.client.post(self.url, payload, format="json")
        self.assertIn(
            response.status_code,
            {status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN},
        )

    def test_post_forbidden_for_non_admin_role(self) -> None:
        """Un usuario autenticado pero sin rol ADMIN no puede crear usuarios legacy (403)."""

        normal_password = "userpass123"
        normal_rut = "22222222-2"
        normal_user = User.objects.create_user(
            username=normal_rut,
            password=normal_password,
            is_staff=False,
            is_superuser=False,
        )

        refresh = RefreshToken.for_user(normal_user)
        refresh["rut_usuario"] = normal_rut
        refresh["role"] = "PARTICIPANTE"

        access = refresh.access_token
        access["rut_usuario"] = normal_rut
        access["role"] = "PARTICIPANTE"

        token = str(access)
        headers = {"HTTP_AUTHORIZATION": f"Bearer {token}"}

        payload = {
            "rut_usuario": "11.111.111-1",
            "contrasena": "dummy-pass",
            "nombres": "Juan",
            "apellidos": "Pérez",
            "telefono": "",
            "correo": "juan@example.com",
            "id_tipo_usuario": 3,
        }
        response = self.client.post(self.url, payload, format="json", **headers)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_invalid_id_tipo_usuario_returns_400(self) -> None:
        """Si id_tipo_usuario no es entero válido, debe devolver 400 sin tocar BD legacy."""

        response = self.client.get(f"{self.url}?id_tipo_usuario=abc", **self.auth_headers)
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            response.data.get("detail"),
            "id_tipo_usuario debe ser un entero válido.",
        )
