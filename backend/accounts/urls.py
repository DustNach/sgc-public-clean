from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from .views import RutLoginView


urlpatterns = [
    path("auth/login/", RutLoginView.as_view(), name="auth-login"),
    path("auth/token/refresh/", TokenRefreshView.as_view(), name="token-refresh"),
]
