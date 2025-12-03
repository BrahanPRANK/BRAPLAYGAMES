from django.contrib import admin
from .models import Consola, Juego, Carrito, Orden

# Registramos los modelos para que aparezcan en el admin
admin.site.register(Consola)
admin.site.register(Juego)
admin.site.register(Carrito)
admin.site.register(Orden)
