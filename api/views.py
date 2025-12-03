from django.shortcuts import render
from django.conf import settings
from django.contrib.auth.models import User
from django.db import transaction # Necesario para operaciones atómicas

# --- Django REST Framework ---
from rest_framework import viewsets, status, filters # <--- IMPORTANTE: Agregamos 'filters'
from rest_framework.views import APIView
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticatedOrReadOnly, IsAuthenticated, AllowAny, IsAdminUser

from django_filters.rest_framework import DjangoFilterBackend

# --- Filtros (Necesitas instalar: pip install django-filter) ---
from django_filters.rest_framework import DjangoFilterBackend 

# --- Modelos y Serializers ---
# AGREGAMOS 'Resena' y 'ResenaSerializer'
from .models import Consola, Juego, Carrito, CarritoItem, Orden, OrdenItem, Resena
from .serializers import (
    ConsolaSerializer, JuegoSerializer, CarritoSerializer
    , RegistroUsuarioSerializer, ResenaSerializer, OrdenAdminSerializer
)

# --- Stripe ---
import stripe

# --- Google Auth ---
from google.oauth2 import id_token
from google.auth.transport import requests as google_requests
from rest_framework_simplejwt.tokens import RefreshToken

# --- JWT Personalizado ---
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.views import TokenObtainPairView


# ==========================================
# 🎮 VISTAS DE PRODUCTOS (Consolas y Juegos)
# ==========================================

class ConsolaViewSet(viewsets.ModelViewSet):
    queryset = Consola.objects.all()
    serializer_class = ConsolaSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]

    # --- FILTROS PARA CONSOLAS ---
    filter_backends = [filters.SearchFilter]
    search_fields = ['nombre', 'marca'] # Permite buscar por texto

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            self.permission_classes = [IsAdminUser]
        return super().get_permissions()

    def perform_create(self, serializer):
        serializer.save(vendedor=self.request.user)

class JuegoViewSet(viewsets.ModelViewSet):
    queryset = Juego.objects.all()
    serializer_class = JuegoSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]

    # --- SISTEMA DE FILTROS AVANZADO ---
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    
    # 1. Filtros exactos (Categoría/Genero, Consola ID)
    # URL Ejemplo: /api/juegos/?genero=Aventura&consola_categoria=1
    filterset_fields = ['genero', 'consola_categoria'] 
    
    # 2. Buscador de texto (Nombre del juego o genero)
    # URL Ejemplo: /api/juegos/?search=God of War
    search_fields = ['nombre', 'genero']

    # 3. Ordenamiento (Por precio o fecha)
    # URL Ejemplo: /api/juegos/?ordering=precio (ascendente) o ordering=-precio (descendente)
    ordering_fields = ['precio', 'fecha_creacion']

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            self.permission_classes = [IsAdminUser]
        return super().get_permissions()

    def perform_create(self, serializer):
        serializer.save(vendedor=self.request.user)


# ==========================================
# ⭐ VISTA DE RESEÑAS (NUEVO)
# ==========================================

class ResenaViewSet(viewsets.ModelViewSet):
    queryset = Resena.objects.all()
    serializer_class = ResenaSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]

    # Filtros para ver reseñas de un juego o consola especifico
    # URL: /api/resenas/?juego=1  o  /api/resenas/?consola=2
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ['juego', 'consola']

    def perform_create(self, serializer):
        # Asigna el usuario logueado a la reseña automáticamente
        serializer.save(usuario=self.request.user)


# ==========================================
# 🛒 VISTA DEL CARRITO 
# ==========================================

class CarritoViewSet(viewsets.ViewSet):
    permission_classes = [IsAuthenticated]

    def list(self, request):
        carrito, created = Carrito.objects.get_or_create(usuario=request.user)
        serializer = CarritoSerializer(carrito, context={'request': request}) 
        return Response(serializer.data)

    @action(detail=False, methods=['post'])
    def agregar(self, request):
        carrito, created = Carrito.objects.get_or_create(usuario=request.user)
        
        juego_id = request.data.get('juego_id')
        consola_id = request.data.get('consola_id')
        cantidad = int(request.data.get('cantidad', 1))

        try:
            if juego_id:
                producto = Juego.objects.get(id=juego_id)
                item, created = CarritoItem.objects.get_or_create(carrito=carrito, juego=producto)
            elif consola_id:
                producto = Consola.objects.get(id=consola_id)
                item, created = CarritoItem.objects.get_or_create(carrito=carrito, consola=producto)
            else:
                return Response({"error": "Debes enviar juego_id o consola_id"}, status=status.HTTP_400_BAD_REQUEST)

            stock_actual = producto.stock

            if not created: 
                nueva_cantidad = item.cantidad + cantidad
            else:
                nueva_cantidad = cantidad
            
            if nueva_cantidad > stock_actual:
                 return Response({
                    "error": f"Stock insuficiente. Sólo hay {stock_actual} unidades disponibles de {producto.nombre}.",
                    "stock_disponible": stock_actual
                }, status=status.HTTP_400_BAD_REQUEST)
            
            item.cantidad = nueva_cantidad
            item.save()
            return Response({"mensaje": f"Producto agregado. Cantidad total: {item.cantidad}"}, status=status.HTTP_200_OK)

        except (Juego.DoesNotExist, Consola.DoesNotExist):
            return Response({"error": "Producto no encontrado"}, status=status.HTTP_404_NOT_FOUND)
        
    @action(detail=False, methods=['post'])
    def actualizar_cantidad(self, request):
        carrito, _ = Carrito.objects.get_or_create(usuario=request.user)
        item_id = request.data.get('item_id')
        nueva_cantidad = int(request.data.get('cantidad', 1))

        try:
            item = CarritoItem.objects.get(id=item_id, carrito=carrito)
            producto = item.juego if item.juego else item.consola
            stock_actual = producto.stock

            if nueva_cantidad <= 0:
                item.delete()
                return Response({"mensaje": "Producto eliminado del carrito"}, status=status.HTTP_200_OK)
            
            if nueva_cantidad > stock_actual:
                 return Response({
                    "error": f"Stock insuficiente. Sólo hay {stock_actual} unidades disponibles de {producto.nombre}.",
                    "stock_disponible": stock_actual
                }, status=status.HTTP_400_BAD_REQUEST)

            item.cantidad = nueva_cantidad
            item.save()
            return Response({"mensaje": "Cantidad actualizada"}, status=status.HTTP_200_OK)

        except CarritoItem.DoesNotExist:
            return Response({"error": "Item del carrito no encontrado"}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)


    @action(detail=False, methods=['post'])
    def eliminar_item(self, request):
        carrito, _ = Carrito.objects.get_or_create(usuario=request.user)
        item_id = request.data.get('item_id')

        try:
            item = CarritoItem.objects.get(id=item_id, carrito=carrito)
            item.delete()
            return Response({"mensaje": "Producto eliminado del carrito"}, status=status.HTTP_200_OK)

        except CarritoItem.DoesNotExist:
            return Response({"error": "Item del carrito no encontrado"}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)


# ==========================================
# 💳 VISTA DE PAGOS (MODIFICADA PARA DATOS DE ENVÍO)
# ==========================================

class CrearIntentoPago(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        stripe.api_key = settings.STRIPE_SECRET_KEY
        user = request.user
        
        # <<< CAPTURA DE DATOS DEL CLIENTE DESDE EL FRONTEND >>>
        nombre_cliente = request.data.get('nombre_cliente')
        direccion_envio = request.data.get('direccion_envio')
        
        if not nombre_cliente or not direccion_envio:
            return Response({"error": "Faltan datos de envío (nombre y/o dirección)."}, status=status.HTTP_400_BAD_REQUEST)
        # <<< FIN CAPTURA >>>

        try:
            carrito = Carrito.objects.get(usuario=user)
            if not carrito.items.exists():
                return Response({"error": "El carrito está vacío"}, status=status.HTTP_400_BAD_REQUEST)
        except Carrito.DoesNotExist:
            return Response({"error": "No tienes carrito"}, status=status.HTTP_404_NOT_FOUND)

        total_decimal = carrito.total 
        total_centavos = int(total_decimal * 100)

        try:
            # 1. Crear intención de pago en Stripe
            intent = stripe.PaymentIntent.create(
                amount=total_centavos,
                currency='usd',
                metadata={'usuario_id': user.id} 
            )

            # 2. CREAR LA ORDEN EN LA BD (Estado: 'pendiente') con los datos de envío
            orden = Orden.objects.create(
                usuario=user,
                total=total_decimal,
                estado='pendiente', 
                stripe_id=intent['id'],
                # <<< GUARDAR DATOS DE ENVÍO EN LA ORDEN >>>
                nombre_cliente=nombre_cliente, 
                direccion_envio=direccion_envio 
                # <<< FIN GUARDAR DATOS >>>
            )

            # Guardar snapshot de los items
            for item in carrito.items.all():
                nombre_prod = item.juego.nombre if item.juego else item.consola.nombre
                OrdenItem.objects.create(
                    orden=orden,
                    juego_nombre=nombre_prod,
                    cantidad=item.cantidad,
                    precio_al_momento=item.subtotal
                )
            
            return Response({'clientSecret': intent['client_secret'], 'order_id': orden.id})

        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_403_FORBIDDEN)


class FinalizarOrdenView(APIView):
    """
    Vista que se llama después de que Stripe confirma el pago.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        order_id = request.data.get('order_id')
        
        try:
            with transaction.atomic():
                orden = Orden.objects.get(id=order_id, usuario=request.user, estado='pendiente')
                carrito = Carrito.objects.get(usuario=request.user)

                # 1. Disminuir el Stock de los productos
                for item in orden.items.all():
                    producto = None
                    if item.juego_nombre:
                        try:
                            producto = Juego.objects.get(nombre=item.juego_nombre) 
                        except Juego.DoesNotExist:
                            pass
                    
                    if not producto and item.consola_nombre:
                        try:
                            producto = Consola.objects.get(nombre=item.consola_nombre)
                        except Consola.DoesNotExist:
                            pass

                    if producto:
                        if producto.stock >= item.cantidad:
                            producto.stock -= item.cantidad
                            producto.save()
                        else:
                            raise Exception(f"Fallo de Stock: {producto.nombre} no tiene {item.cantidad} unidades.")

                # 2. Vaciar el carrito
                carrito.items.all().delete()
                
                # 3. Actualizar el estado de la Orden
                orden.estado = 'pagado'
                orden.save()
                
                return Response({"mensaje": f"Orden {order_id} finalizada y stock actualizado"}, status=status.HTTP_200_OK)

        except Orden.DoesNotExist:
            return Response({"error": "Orden no encontrada o ya ha sido finalizada"}, status=status.HTTP_404_NOT_FOUND)
        except Carrito.DoesNotExist:
            return Response({"error": "Carrito no encontrado"}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)


# ==========================================
# 👤 REGISTRO DE USUARIOS (Cliente Normal)
# ==========================================

class RegistroView(APIView):
    permission_classes = [AllowAny] 

    def post(self, request):
        serializer = RegistroUsuarioSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response({"mensaje": "Usuario creado exitosamente"}, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)


# ==========================================
# 🌐 LOGIN CON GOOGLE
# ==========================================

class GoogleLoginView(APIView):
    permission_classes = [AllowAny] 

    def post(self, request):
        token = request.data.get('token')
        # Asegurate de que este ID sea el correcto de tu proyecto Google Cloud
        GOOGLE_CLIENT_ID = "755339127458-jao55ek870qo2r715pq6t3joeecqsi9u.apps.googleusercontent.com"

        try:
            id_info = id_token.verify_oauth2_token(token, google_requests.Request(), GOOGLE_CLIENT_ID)
            email = id_info['email']
            first_name = id_info.get('given_name', '')
            last_name = id_info.get('family_name', '')

            try:
                user = User.objects.get(email=email)
            except User.DoesNotExist:
                user = User.objects.create(
                    username=email,
                    email=email,
                    first_name=first_name,
                    last_name=last_name
                )

            refresh = RefreshToken.for_user(user)
            access_token = refresh.access_token
            
            access_token['username'] = user.username
            access_token['es_admin'] = user.is_staff 

            return Response({
                'refresh': str(refresh),
                'access': str(access_token),
                'es_admin': user.is_staff,
                'username': user.username
            })

        except ValueError:
            return Response({'error': 'Token de Google inválido'}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


# ==========================================
# 🔐 LOGIN NORMAL (Con Rol Admin)
# ==========================================

class MyTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token['username'] = user.username 
        token['es_admin'] = user.is_staff 
        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        data['username'] = self.user.username
        data['es_admin'] = self.user.is_staff
        return data

class MyTokenObtainPairView(TokenObtainPairView):
    serializer_class = MyTokenObtainPairSerializer

class OrdenAdminViewSet(viewsets.ReadOnlyModelViewSet):
    """
    Vista exclusiva para administradores.
    Permite ver TODAS las órdenes de todos los usuarios.
    """
    serializer_class = OrdenAdminSerializer
    permission_classes = [IsAdminUser] # Solo el admin puede ver esto
    queryset = Orden.objects.all().order_by('-fecha_creacion') # Las más nuevas primero