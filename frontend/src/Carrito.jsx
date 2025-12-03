// carrito.jsx
import { useEffect, useState } from 'react'
import axios from 'axios'
import { Link } from 'react-router-dom'

function Carrito() {
  const [carrito, setCarrito] = useState(null)
  const [error, setError] = useState(null)
  const [cargando, setCargando] = useState(true)

  const obtenerCarrito = async () => {
    const token = localStorage.getItem('access_token')
    if (!token) {
        setCargando(false)
        return
    }

    try {
      // Petición autenticada a Django
      const response = await axios.get('http://127.0.0.1:8000/api/carrito/', {
        headers: {  // 
            Authorization: `Bearer ${token}` 
        }
      })
      setCarrito(response.data)
      setError(null)
    } catch (error) {
      console.error("Error al obtener carrito:", error)
      setError("No se pudo cargar el carrito. Intenta iniciar sesión nuevamente.")
    } finally {
        setCargando(false)
    }
  }

  useEffect(() => {
    obtenerCarrito()
  }, [])
  
  // --- FUNCIONES DE MANEJO DE ITEMS ---

  const actualizarCantidad = async (itemId, nuevaCantidad) => {
    const token = localStorage.getItem('access_token')
    if (!token) return

    try {
        const url = 'http://127.0.0.1:8000/api/carrito/actualizar_cantidad/'
        await axios.post(url, 
            { item_id: itemId, cantidad: nuevaCantidad },
            { headers: { Authorization: `Bearer ${token}` } }
        )
        // Recargar el carrito para obtener los nuevos totales y datos
        obtenerCarrito()
    } catch (error) {
        console.error("Error al actualizar cantidad:", error)
        // Manejar el error de stock insuficiente del backend
        if (error.response && error.response.status === 400 && error.response.data.stock_disponible) {
            const stock = error.response.data.stock_disponible
            alert(`Stock insuficiente. Solo quedan ${stock} unidades disponibles.`)
        } else {
            alert("Error al actualizar la cantidad.")
        }
    }
  }

  const eliminarItem = async (itemId) => {
    const token = localStorage.getItem('access_token')
    if (!token) return

    if (!window.confirm("¿Estás seguro de que quieres eliminar este producto del carrito?")) {
        return
    }

    try {
        const url = 'http://127.0.0.1:8000/api/carrito/eliminar_item/'
        await axios.post(url, 
            { item_id: itemId },
            { headers: { Authorization: `Bearer ${token}` } }
        )
        // Recargar el carrito
        obtenerCarrito()
    } catch (error) {
        console.error("Error al eliminar item:", error)
        alert("Error al eliminar el producto del carrito.")
    }
  }
  
  // --- RENDERING ---

  if (cargando) return <div style={{ padding: '20px' }}>Cargando carrito...</div>
  if (error) return <div style={{ padding: '20px', color: 'red' }}>{error}</div>
  if (!carrito) return <div style={{ padding: '20px' }}>Por favor, inicia sesión para ver tu carrito.</div>


  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '20px', fontFamily: 'Arial, sans-serif' }}>
      <h2 style={{ borderBottom: '2px solid #333', paddingBottom: '10px' }}>🛒 Tu Carrito de Compras</h2> {/* */}

      {carrito.items.length === 0 ? ( // 
        <p>Tu carrito está vacío. <Link to="/">Ir a comprar juegos</Link></p>
      ) : (
        <>
          {/* Lista de Productos */}
          <div style={{ marginTop: '20px' }}>
            {carrito.items.map((item) => (
              <div key={item.id} style={{ 
                display: 'flex', // 
                alignItems: 'center', 
                borderBottom: '1px solid #eee', 
                padding: '15px 0' 
              }}>
                {/* Imagen pequeña */}
                {/* */}
                {item.imagen && (
                  <img src={`http://127.0.0.1:8000${item.imagen}`} alt="juego" style={{ width: '80px', height: '80px', objectFit: 'cover', borderRadius: '8px', marginRight: '20px' }} />
                )}
                
                <div style={{ flexGrow: 1 }}> {/* */}
                  <h3 style={{ margin: '0 0 5px 0' }}>{item.producto_nombre}</h3>
                  <p style={{ margin: '0 0 5px 0', color: '#888', fontSize: '0.9em' }}>Stock disponible: {item.stock_disponible}</p>
                  
                  {/* Controles de Cantidad */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '10px' }}>
                    <button 
                      onClick={() => actualizarCantidad(item.id, item.cantidad - 1)}
                      style={{ padding: '5px 10px', border: '1px solid #666', background: 'none', cursor: 'pointer' }}
                    >-</button>
                    <input 
                        type="number" 
                        value={item.cantidad} 
                        onChange={(e) => actualizarCantidad(item.id, parseInt(e.target.value) || 0)}
                        style={{ width: '50px', textAlign: 'center', padding: '5px' }}
                        min="1"
                        max={item.stock_disponible}
                    />
                    <button 
                      onClick={() => actualizarCantidad(item.id, item.cantidad + 1)}
                      // Limitar el botón si ya alcanzó el stock máximo
                      disabled={item.cantidad >= item.stock_disponible}
                      style={{ 
                          padding: '5px 10px', 
                          border: '1px solid #666', 
                          background: item.cantidad >= item.stock_disponible ? '#888' : '#333', 
                          color: 'white', 
                          cursor: 'pointer' 
                      }}
                    >+</button>
                    
                    <button 
                        onClick={() => eliminarItem(item.id)}
                        style={{ padding: '5px 10px', background: '#e74c3c', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', marginLeft: '20px' }}
                    >Eliminar X</button>
                  </div>
                </div>

                <div style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>
                    ${item.subtotal} {/* */}
                </div>
              </div>
            ))}
          </div>

          {/* Resumen y Botón de Pago */}
          <div style={{ marginTop: '30px', textAlign: 'right' }}>
            <h3>Total a Pagar: <span style={{ color: '#27ae60', fontSize: '1.5rem' }}>${carrito.total}</span></h3> {/* */}
            
            <Link to="/checkout">
              <button style={{
                  padding: '15px 30px', 
                  backgroundColor: '#27ae60', 
                  color: 'white', 
                  border: 'none', 
                  borderRadius: '8px', // 
                  fontSize: '1.1rem', 
                  cursor: 'pointer',
                  fontWeight: 'bold'
              }}>Proceder al Pago 💳</button>
            </Link>
          </div>
        </>
      )}
    </div>
  )
}

export default Carrito