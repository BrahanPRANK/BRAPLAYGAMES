from rest_framework import permissions

class IsVendedorOrReadOnly(permissions.BasePermission):
    """
    Permite a cualquiera ver (GET), pero solo a los Vendedores crear/editar (POST, PUT, DELETE).
    """
    def has_permission(self, request, view):
        # Si es solo leer (GET, HEAD, OPTIONS), dejar pasar a todos
        if request.method in permissions.SAFE_METHODS:
            return True
        
        # Si quiere editar/crear, debe estar logueado Y ser vendedor
        return request.user.is_authenticated and hasattr(request.user, 'perfil') and request.user.perfil.es_vendedor

class IsOwnerOrReadOnly(permissions.BasePermission):
    """
    Solo permite editar el objeto si el usuario es el dueño (vendedor original).
    """
    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        return obj.vendedor == request.user