"""
Autenticación del panel de administración de Centro Motos (front).

El admin entra con usuario y clave de un User de Django con is_staff=True.
El login devuelve un token firmado (django.core.signing) que el front manda en
el header:  Authorization: Token <token>
No requiere tablas nuevas; el token vence a las ADMIN_TOKEN_HORAS horas.
"""
from django.contrib.auth.models import User
from django.core import signing
from rest_framework import authentication, exceptions, permissions

ADMIN_TOKEN_SALT = "gestion.admin-panel"
ADMIN_TOKEN_HORAS = 12


def generar_token_admin(user):
    return signing.dumps({"uid": user.pk}, salt=ADMIN_TOKEN_SALT)


class AdminTokenAuthentication(authentication.BaseAuthentication):
    keyword = "Token"

    def authenticate(self, request):
        header = authentication.get_authorization_header(request).split()
        if not header or header[0].lower() != self.keyword.lower().encode():
            return None
        if len(header) != 2:
            raise exceptions.AuthenticationFailed("Token inválido")
        try:
            data = signing.loads(
                header[1].decode(), salt=ADMIN_TOKEN_SALT, max_age=ADMIN_TOKEN_HORAS * 3600
            )
        except signing.SignatureExpired:
            raise exceptions.AuthenticationFailed("La sesión expiró, vuelva a ingresar")
        except signing.BadSignature:
            raise exceptions.AuthenticationFailed("Token inválido")

        user = User.objects.filter(pk=data.get("uid"), is_active=True, is_staff=True).first()
        if not user:
            raise exceptions.AuthenticationFailed("Usuario no habilitado")
        return (user, None)

    def authenticate_header(self, request):
        return self.keyword


class EsAdminCentroMotos(permissions.BasePermission):
    message = "Solo Centro Motos puede realizar esta acción"

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.is_staff)
