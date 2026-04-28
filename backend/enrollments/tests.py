from django.contrib.auth.models import User
from rest_framework import status
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken


class InscripcionDiplomaUploadViewTests(APITestCase):
    """Tests básicos para el endpoint de subida de diplomas.

    Evitamos depender de tablas legacy: solo cubrimos casos donde la vista
    responde 400 por falta de archivo o 401/403 por falta de autenticación.
    """

    def setUp(self) -> None:
        # Usuario ADMIN para obtener un JWT válido sin llamar al endpoint de login
        self.password = "adminpass123"
        self.normalized_rut = "77777777-7"
        self.user = User.objects.create_user(
            username=self.normalized_rut,
            password=self.password,
            is_staff=True,
            is_superuser=True,
        )

        refresh = RefreshToken.for_user(self.user)
        refresh["rut_usuario"] = self.normalized_rut
        refresh["role"] = "ADMIN"

        access = refresh.access_token
        access["rut_usuario"] = self.normalized_rut
        access["role"] = "ADMIN"

        self.access = str(access)
        self.auth_headers = {"HTTP_AUTHORIZATION": f"Bearer {self.access}"}

        # Valores arbitrarios; no deben resolverse en BD porque forzamos el 400
        self.rut_usuario = "11111111-1"
        self.codigo_curso = 123456
        self.rut_empresa = "76.123.456-7"
        self.url = f"/api/v1/inscripciones/{self.rut_usuario}/{self.codigo_curso}/{self.rut_empresa}/diploma/"

    def test_upload_without_file_returns_400(self) -> None:
        """Sin campo 'file', el endpoint debe devolver 400."""

        response = self.client.post(self.url, {}, format="multipart", **self.auth_headers)
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            response.data.get("detail"),
            "Se requiere un archivo en el campo 'file'.",
        )

    def test_upload_requires_authentication(self) -> None:
        """Sin JWT, la vista debe responder 401/403 según la configuración de DRF."""

        response = self.client.post(self.url, {}, format="multipart")
        self.assertIn(
            response.status_code,
            {status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN},
        )

    def test_upload_forbidden_for_non_admin_role(self) -> None:
        """Un usuario autenticado pero sin rol ADMIN no puede subir diplomas (403)."""

        # Usuario normal, sin privilegios de admin
        normal_password = "userpass123"
        normal_rut = "33333333-3"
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

        response = self.client.post(self.url, {}, format="multipart", **headers)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)


class InscripcionCredencialUploadViewTests(APITestCase):
    """Tests análogos para el endpoint de subida de credenciales."""

    def setUp(self) -> None:
        self.password = "adminpass123"
        self.normalized_rut = "66666666-6"
        self.user = User.objects.create_user(
            username=self.normalized_rut,
            password=self.password,
            is_staff=True,
            is_superuser=True,
        )

        refresh = RefreshToken.for_user(self.user)
        refresh["rut_usuario"] = self.normalized_rut
        refresh["role"] = "ADMIN"

        access = refresh.access_token
        access["rut_usuario"] = self.normalized_rut
        access["role"] = "ADMIN"

        self.access = str(access)
        self.auth_headers = {"HTTP_AUTHORIZATION": f"Bearer {self.access}"}

        self.rut_usuario = "22222222-2"
        self.codigo_curso = 654321
        self.rut_empresa = "76.765.432-1"
        self.url = f"/api/v1/inscripciones/{self.rut_usuario}/{self.codigo_curso}/{self.rut_empresa}/credencial/"

    def test_upload_without_file_returns_400(self) -> None:
        response = self.client.post(self.url, {}, format="multipart", **self.auth_headers)
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            response.data.get("detail"),
            "Se requiere un archivo en el campo 'file'.",
        )

    def test_upload_requires_authentication(self) -> None:
        response = self.client.post(self.url, {}, format="multipart")
        self.assertIn(
            response.status_code,
            {status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN},
        )

    def test_upload_forbidden_for_non_admin_role(self) -> None:
        """Un usuario autenticado pero sin rol ADMIN no puede subir credenciales (403)."""

        normal_password = "userpass123"
        normal_rut = "44444444-4"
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

        response = self.client.post(self.url, {}, format="multipart", **headers)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)


class InscripcionParticipanteListViewTests(APITestCase):
    """Tests para el endpoint de listado de inscripciones-participantes."""

    def setUp(self) -> None:
        # Usuario autenticado con JWT, sin necesidad de tocar tablas legacy.
        self.password = "userpass123"
        self.normalized_rut = "12345678-9"
        self.user = User.objects.create_user(
            username=self.normalized_rut,
            password=self.password,
        )

        refresh = RefreshToken.for_user(self.user)
        refresh["rut_usuario"] = self.normalized_rut
        refresh["role"] = "PARTICIPANTE"

        access = refresh.access_token
        access["rut_usuario"] = self.normalized_rut
        access["role"] = "PARTICIPANTE"

        self.access = str(access)
        self.auth_headers = {"HTTP_AUTHORIZATION": f"Bearer {self.access}"}
        self.url = "/api/v1/inscripciones-participantes/"

    def test_requires_authentication(self) -> None:
        response = self.client.get(self.url)
        self.assertIn(
            response.status_code,
            {status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN},
        )

    def test_invalid_codigo_curso_returns_400(self) -> None:
        """Si codigo_curso no es entero válido, debe devolver 400 sin tocar BD legacy."""

        response = self.client.get(f"{self.url}?codigo_curso=abc", **self.auth_headers)
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            response.data.get("detail"),
            "codigo_curso debe ser un entero válido.",
        )
