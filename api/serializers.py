from rest_framework import serializers
from django.contrib.auth.models import User
from .models import Consola, Juego, Carrito, CarritoItem, Orden, Resena, OrdenItem, Perfil


# ============================================
# PERFIL DEL USUARIO (para es_vendedor)
# ============================================

class PerfilSerializer(serializers.ModelSerializer):
    class Meta:
        model = Perfil
        fields = ['es_vendedor']


# ============================================
# SERIALIZER PARA MOSTRAR DATOS DEL USUARIO
# ============================================

class UserSerializer(serializers.ModelSerializer):
    perfil = PerfilSerializer(read_only=True)

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'is_staff', 'perfil']


# ============================================
# 1. SERIALIZER DE RESEÑAS
# ============================================

class ResenaSerializer(serializers.ModelSerializer):
    usuario_nombre = serializers.ReadOnlyField(source='usuario.username')

    class Meta:
        model = Resena
        fields = [
            'id', 'usuario', 'usuario_nombre', 'juego', 'consola',
            'calificacion', 'comentario', 'fecha'
        ]
        read_only_fields = ['usuario', 'fecha']

    def validate_calificacion(self, value):
        if value < 1 or value > 5:
            raise serializers.ValidationError("La calificación debe estar entre 1 y 5 estrellas.")
        return value


# ============================================
# 2. SERIALIZERS DE PRODUCTOS
# ============================================

class ConsolaSerializer(serializers.ModelSerializer):
    promedio_calificacion = serializers.ReadOnlyField()
    cantidad_resenas = serializers.ReadOnlyField()

    class Meta:
        model = Consola
        fields = '__all__'


class JuegoSerializer(serializers.ModelSerializer):
    consola_nombre = serializers.ReadOnlyField(source='consola_categoria.nombre')
    vendedor = serializers.ReadOnlyField(source='vendedor.username')
    promedio_calificacion = serializers.ReadOnlyField()
    cantidad_resenas = serializers.ReadOnlyField()

    class Meta:
        model = Juego
        fields = '__all__'


# ============================================
# 3. SERIALIZERS DEL CARRITO
# ============================================

class CarritoItemSerializer(serializers.ModelSerializer):
    producto_nombre = serializers.SerializerMethodField()
    producto_precio = serializers.SerializerMethodField()
    imagen = serializers.SerializerMethodField()
    subtotal = serializers.ReadOnlyField()

    class Meta:
        model = CarritoItem
        fields = [
            'id', 'juego', 'consola', 'cantidad',
            'producto_nombre', 'producto_precio',
            'imagen', 'subtotal'
        ]

    def get_producto_nombre(self, obj):
        return obj.juego.nombre if obj.juego else obj.consola.nombre

    def get_producto_precio(self, obj):
        return obj.juego.precio if obj.juego else obj.consola.precio

    def get_imagen(self, obj):
        if obj.juego and obj.juego.imagen:
            return obj.juego.imagen.url
        if obj.consola and obj.consola.imagen:
            return obj.consola.imagen.url
        return None


class CarritoSerializer(serializers.ModelSerializer):
    items = CarritoItemSerializer(many=True, read_only=True)
    total = serializers.ReadOnlyField()

    class Meta:
        model = Carrito
        fields = ['id', 'usuario', 'items', 'total']


# ============================================
# 4. SERIALIZER DE REGISTRO
# ============================================

class RegistroUsuarioSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ['username', 'password', 'email']

    def create(self, validated_data):
        password = validated_data.pop('password')
        user = User(**validated_data)
        user.set_password(password)
        user.save()

        # Crear perfil automáticamente
        Perfil.objects.create(usuario=user)

        return user


# ============================================
# 5. ORDENES
# ============================================

class OrdenItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrdenItem
        fields = '__all__'


class OrdenAdminSerializer(serializers.ModelSerializer):
    items = OrdenItemSerializer(many=True, read_only=True)
    usuario_nombre = serializers.ReadOnlyField(source='usuario.username')

    class Meta:
        model = Orden
        fields = [
            'id', 'usuario_nombre', 'total', 'estado', 'fecha_creacion',
            'nombre_cliente', 'direccion_envio', 'items'
        ]
