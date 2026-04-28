from django.contrib.auth.models import User
from rest_framework import status
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken


class CursoPropuestaUploadViewTests(APITestCase):
    """Tests básicos para el endpoint de subida de propuesta de curso.

    Nota importante: los modelos Legacy* tienen managed = False y dependen de
    tablas legacy reales. Aquí solo verificamos comportamientos que no
    requieren que existan registros en BD (por ejemplo errores 400/403).
    """

    def setUp(self) -> None:
        # Usuario ADMIN para generar un JWT de prueba sin depender de tablas legacy
        self.password = "adminpass123"
        self.normalized_rut = "99999999-9"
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

        # Usamos un codigo_curso arbitrario; no debe encontrarse en la BD
        self.codigo_curso = 123456
        self.url = f"/api/v1/curso-versiones/{self.codigo_curso}/propuesta/"

    def test_upload_without_file_returns_400(self) -> None:
        """Si no se envía 'file' en el payload, debe responder 400."""

        response = self.client.post(self.url, {}, format="multipart", **self.auth_headers)
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            response.data.get("detail"),
            "Se requiere un archivo en el campo 'file'.",
        )

    def test_upload_requires_authentication(self) -> None:
        """Sin token JWT, la vista debe responder 401/403 según configuración."""

        response = self.client.post(self.url, {}, format="multipart")
        self.assertIn(
            response.status_code,
            {status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN},
        )


class CursoInformeCierreUploadViewTests(APITestCase):
    """Tests análogos para el endpoint de informe de cierre."""

    def setUp(self) -> None:
        self.password = "adminpass123"
        self.normalized_rut = "88888888-8"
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

        self.codigo_curso = 654321
        self.url = f"/api/v1/curso-versiones/{self.codigo_curso}/informe-cierre/"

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


class RegistrarNuevoCursoViewTests(APITestCase):
    """Tests básicos para el endpoint RegistrarNuevoCursoView.

    Nos centramos en rutas de validación que devuelven 400 sin depender de
    datos reales en las tablas legacy.
    """

    def setUp(self) -> None:
        # Usuario ADMIN para obtener un JWT válido
        self.password = "adminpass123"
        self.normalized_rut = "55555555-5"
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
        self.url = "/api/v1/registrar-nuevo-curso/"

    def _base_version_data(self) -> dict:
        return {
            "codigo_curso": None,
            "codigo_sence": None,
            "fecha_inicio": "2024-01-01",
            "fecha_fin": "2024-01-02",
        }

    def test_is_new_course_requires_curso_data(self) -> None:
        """Cuando isNewCourse es true, cursoData es obligatorio."""

        payload = {
            "courseType": "sence",
            "isNewCourse": True,
            "versionCursoData": self._base_version_data(),
            # cursoData omitido a propósito
        }

        response = self.client.post(self.url, payload, format="json", **self.auth_headers)

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            response.data.get("detail"),
            "cursoData es requerido cuando isNewCourse es true.",
        )

    def test_existing_course_requires_codigo_sence(self) -> None:
        """Cuando isNewCourse es false, se requiere codigo_sence en versionCursoData."""

        version_data = self._base_version_data()
        # Aseguramos que no venga codigo_sence para disparar la validación
        version_data["codigo_sence"] = None

        payload = {
            "courseType": "sence",
            "isNewCourse": False,
            "versionCursoData": version_data,
            # cursoData no es necesario en este caso
        }

        response = self.client.post(self.url, payload, format="json", **self.auth_headers)

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            response.data.get("detail"),
            "codigo_sence es requerido cuando isNewCourse es false.",
        )
