from django.db import models
from django.contrib.auth.models import User
from django.db.models import Avg  # <--- IMPORTANTE: Necesario para calcular el promedio de estrellas

# ============================
# 1. PRODUCTOS (Consolas y Juegos)
# ============================

class Consola(models.Model):
    nombre = models.CharField(max_length=50) # Ej: PlayStation 5
    marca = models.CharField(max_length=50)  # Ej: Sony
    descripcion = models.TextField(blank=True)
    stock = models.PositiveIntegerField()
    precio = models.DecimalField(max_digits=10, decimal_places=2) # Precio de venta
    imagen = models.ImageField(upload_to='consolas/', blank=True, null=True) # FOTO
    fecha_creacion = models.DateTimeField(auto_now_add=True)

    vendedor = models.ForeignKey(User, on_delete=models.CASCADE, related_name="consolas_venta", null=True, blank=True)

    def __str__(self):
        return f"{self.marca} {self.nombre}"

    # --- NUEVAS PROPIEDADES PARA RESEÑAS ---
    @property
    def promedio_calificacion(self):
        # Calcula el promedio de las reseñas asociadas a esta consola
        promedio = self.resenas.aggregate(Avg('calificacion'))['calificacion__avg']
        # Devuelve el promedio redondeado a 1 decimal, o 0.0 si no hay reseñas
        return round(promedio, 1) if promedio else 0.0

    @property
    def cantidad_resenas(self):
        # Cuenta cuántas reseñas tiene
        return self.resenas.count()

class Juego(models.Model):
    nombre = models.CharField(max_length=100) # Ej: God of War
    # Relacionamos el juego con una consola (Ej: este juego es para PS5)
    consola_categoria = models.ForeignKey(Consola, on_delete=models.CASCADE, related_name="juegos_compatibles") 
    genero = models.CharField(max_length=50)
    stock = models.PositiveIntegerField()
    precio = models.DecimalField(max_digits=10, decimal_places=2)
    imagen = models.ImageField(upload_to='juegos/', blank=True, null=True) # FOTO
    fecha_creacion = models.DateTimeField(auto_now_add=True)
    vendedor = models.ForeignKey(User, on_delete=models.CASCADE, related_name="juegos_venta", null=True, blank=True)

    def __str__(self):
        return f"{self.nombre} ({self.consola_categoria.nombre})"

    # --- NUEVAS PROPIEDADES PARA RESEÑAS ---
    @property
    def promedio_calificacion(self):
        promedio = self.resenas.aggregate(Avg('calificacion'))['calificacion__avg']
        return round(promedio, 1) if promedio else 0.0

    @property
    def cantidad_resenas(self):
        return self.resenas.count()

# ============================
# 2. EL CARRITO (La cesta de compras)
# ============================

class Carrito(models.Model):
    usuario = models.OneToOneField(User, on_delete=models.CASCADE, related_name="carrito")
    creado_en = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Carrito de {self.usuario.username}"
    
    @property
    def total(self):
        # Suma el subtotal de todos los items en el carrito
        return sum(item.subtotal for item in self.items.all())

class CarritoItem(models.Model):
    carrito = models.ForeignKey(Carrito, on_delete=models.CASCADE, related_name="items")
    
    # El item puede ser un Juego O una Consola
    juego = models.ForeignKey(Juego, on_delete=models.CASCADE, null=True, blank=True)
    consola = models.ForeignKey(Consola, on_delete=models.CASCADE, null=True, blank=True)
    
    cantidad = models.PositiveIntegerField(default=1)

    @property
    def subtotal(self):
        if self.juego:
            return self.juego.precio * self.cantidad
        elif self.consola:
            return self.consola.precio * self.cantidad
        return 0

    def __str__(self):
        producto = self.juego.nombre if self.juego else self.consola.nombre
        return f"{self.cantidad} x {producto}"

# ============================
# 3. LA ORDEN (El recibo final)
# ============================

class Orden(models.Model):
    ESTADOS = [
        ('pendiente', 'Pendiente'),
        ('pagado', 'Pagado'),
        ('enviado', 'Enviado'),
        ('entregado', 'Entregado'),
    ]
    usuario = models.ForeignKey(User, on_delete=models.CASCADE, related_name="ordenes")
    total = models.DecimalField(max_digits=10, decimal_places=2)
    estado = models.CharField(max_length=20, choices=ESTADOS, default='pendiente')
    fecha_creacion = models.DateTimeField(auto_now_add=True)
    stripe_id = models.CharField(max_length=100, blank=True, null=True)

    # <<< CAMPOS DE ENVÍO >>>
    nombre_cliente = models.CharField(max_length=255, verbose_name="Nombre del Cliente")
    direccion_envio = models.TextField(verbose_name="Dirección de Envío")
    # <<< FIN CAMPOS DE ENVÍO >>>

    def __str__(self):
        return f"Orden #{self.id} - {self.usuario.username}"

class OrdenItem(models.Model):
    orden = models.ForeignKey(Orden, on_delete=models.CASCADE, related_name="items")
    # Guardamos qué compró, pero permitimos que sea null si borran el producto de la tienda en el futuro
    juego_nombre = models.CharField(max_length=100, blank=True, null=True)
    consola_nombre = models.CharField(max_length=100, blank=True, null=True)
    
    cantidad = models.PositiveIntegerField()
    precio_al_momento = models.DecimalField(max_digits=10, decimal_places=2)

    def __str__(self):
        prod = self.juego_nombre if self.juego_nombre else self.consola_nombre
        return f"{self.cantidad} x {prod}"

# ============================
# 4. RESEÑAS (NUEVO SISTEMA)
# ============================

class Resena(models.Model):
    usuario = models.ForeignKey(User, on_delete=models.CASCADE)
    
    # Una reseña puede pertenecer a un Juego O a una Consola (pero no a ambos a la vez)
    juego = models.ForeignKey(Juego, on_delete=models.CASCADE, related_name="resenas", null=True, blank=True)
    consola = models.ForeignKey(Consola, on_delete=models.CASCADE, related_name="resenas", null=True, blank=True)
    
    calificacion = models.PositiveSmallIntegerField() # Guardará un número del 1 al 5
    comentario = models.TextField()
    fecha = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        producto = self.juego.nombre if self.juego else self.consola.nombre
        return f"Reseña de {self.usuario.username} sobre {producto} ({self.calificacion})"

# ============================
# 5. PERFIL DE USUARIO
# ============================

class Perfil(models.Model):
    usuario = models.OneToOneField(User, on_delete=models.CASCADE, related_name='perfil')
    es_vendedor = models.BooleanField(default=False) # True = Vendedor, False = Comprador

    def __str__(self):
        return f"Perfil de {self.usuario.username} - Vendedor: {self.es_vendedor}"