# C:\proyecto_empresariales\api\urls.py
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    ConsolaViewSet, JuegoViewSet, CarritoViewSet, ResenaViewSet,
    CrearIntentoPago, RegistroView, GoogleLoginView, FinalizarOrdenView, OrdenAdminViewSet
)

router = DefaultRouter()
router.register(r'consolas', ConsolaViewSet)
router.register(r'juegos', JuegoViewSet)
# Mapea las acciones personalizadas: /api/carrito/actualizar_cantidad/ y /api/carrito/eliminar_item/
router.register(r'carrito', CarritoViewSet, basename='carrito')
router.register(r'resenas', ResenaViewSet)
router.register(r'admin-ordenes', OrdenAdminViewSet, basename='admin-ordenes')

urlpatterns = [
    path('', include(router.urls)),
    
    # Rutas de autenticación y pago
    path('pagar/', CrearIntentoPago.as_view(), name='pagar'),
    path('registro/', RegistroView.as_view(), name='registro'),
    path('google-login/', GoogleLoginView.as_view(), name='google_login'),
    
    # RUTA CRUCIAL: Se llama después del pago de Stripe
    path('finalizar-orden/', FinalizarOrdenView.as_view(), name='finalizar_orden'), 
]