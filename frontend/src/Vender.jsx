"use client"

import { useState, useEffect } from "react"
import axios from "axios"
import { useNavigate } from "react-router-dom"
import styles from "./Vender.module.css"

function Vender() {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState("pedidos")

  // --- ESTADOS DE PEDIDOS ---
  const [ordenes, setOrdenes] = useState([])

  // NUEVOS ESTADOS PARA ELIMINACIÓN
  const [seleccionados, setSeleccionados] = useState([])
  const [selectAll, setSelectAll] = useState(false)

  // --- ESTADOS DE PRODUCTOS (CRUD) ---
  const [productos, setProductos] = useState([])
  const [consolasLista, setConsolasLista] = useState([])

  const [modoEdicion, setModoEdicion] = useState(false)
  const [idEdicion, setIdEdicion] = useState(null)
  const [tipoProducto, setTipoProducto] = useState("juego")

  const [formData, setFormData] = useState({
    nombre: "",
    marca: "",
    descripcion: "",
    genero: "",
    consola_categoria: "",
    stock: 0,
    precio: 0,
    imagen: null,
  })

  // 1. VERIFICAR ADMIN Y CARGAR DATOS
  useEffect(() => {
    const token = localStorage.getItem("access_token")
    if (!token) {
      navigate("/login")
      return
    }
    cargarDatos()
  }, [activeTab])

  const cargarDatos = async () => {
    try {
      if (activeTab === "pedidos") {
        const res = await axios.get("/api/admin-ordenes/")
        setOrdenes(res.data)
      } else {
        const resJuegos = await axios.get("/api/juegos/")
        const resConsolas = await axios.get("/api/consolas/")

        const juegosConTipo = resJuegos.data.map((j) => ({ ...j, tipo: "juego" }))
        const consolasConTipo = resConsolas.data.map((c) => ({ ...c, tipo: "consola" }))

        setProductos([...consolasConTipo, ...juegosConTipo])
        setConsolasLista(resConsolas.data)
      }
    } catch (error) {
      console.error("Error cargando datos admin", error)
      if (error.response && error.response.status === 403) {
        alert("Acceso denegado: Se requieren permisos de Administrador.")
        navigate("/")
      }
    }
  }

  // ==========================================
  // LÓGICA DE PEDIDOS (Eliminar, seleccionar)
  // ==========================================

  const toggleSeleccion = (id) => {
    let copia = [...seleccionados]

    if (copia.includes(id)) {
      copia = copia.filter((x) => x !== id)
    } else {
      copia.push(id)
    }
    setSeleccionados(copia)
  }

  const toggleSelectAll = () => {
    if (selectAll) {
      setSeleccionados([])
    } else {
      setSeleccionados(ordenes.map((o) => o.id))
    }
    setSelectAll(!selectAll)
  }

  const eliminarPedido = async (id) => {
    if (!window.confirm(`¿Eliminar pedido #${id}?`)) return

    try {
      await axios.delete(`/api/admin-ordenes/${id}/`)
      cargarDatos()
    } catch (error) {
      alert("Error al eliminar pedido.")
    }
  }

  const eliminarPedidosSeleccionados = async () => {
    if (seleccionados.length === 0) return alert("No hay pedidos seleccionados.")

    if (!window.confirm(`¿Eliminar ${seleccionados.length} pedidos seleccionados?`)) return

    try {
      await Promise.all(
        seleccionados.map((id) => axios.delete(`/api/admin-ordenes/${id}/`))
      )

      setSeleccionados([])
      setSelectAll(false)
      cargarDatos()
    } catch (error) {
      alert("Error eliminando pedidos seleccionados.")
    }
  }

  // ==========================================
  // LÓGICA DE CRUD PRODUCTOS
  // ==========================================

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData({ ...formData, [name]: value })
  }

  const handleFileChange = (e) => {
    setFormData({ ...formData, imagen: e.target.files[0] })
  }

  const handleSubmitProducto = async (e) => {
    e.preventDefault()

    const data = new FormData()
    data.append("nombre", formData.nombre)
    data.append("stock", formData.stock)
    data.append("precio", formData.precio)
    if (formData.imagen instanceof File) {
      data.append("imagen", formData.imagen)
    }

    if (tipoProducto === "consola") {
      data.append("marca", formData.marca)
      data.append("descripcion", formData.descripcion)
    } else {
      data.append("genero", formData.genero)
      data.append("consola_categoria", formData.consola_categoria)
    }

    try {
      const url = tipoProducto === "juego" ? "/api/juegos/" : "/api/consolas/"

      if (modoEdicion) {
        await axios.patch(`${url}${idEdicion}/`, data)
        alert("Producto actualizado correctamente")
      } else {
        await axios.post(url, data)
        alert("Producto creado exitosamente")
      }

      resetForm()
      cargarDatos()
    } catch (error) {
      console.error(error)
      alert("Error al guardar producto. Revisa los campos.")
    }
  }

  const cargarParaEditar = (prod) => {
    setModoEdicion(true)
    setIdEdicion(prod.id)
    setTipoProducto(prod.tipo)

    setFormData({
      nombre: prod.nombre,
      marca: prod.marca || "",
      descripcion: prod.descripcion || "",
      genero: prod.genero || "",
      consola_categoria: prod.consola_categoria || "",
      stock: prod.stock,
      precio: prod.precio,
      imagen: null,
    })

    window.scrollTo(0, 0)
  }

  const eliminarProducto = async (prod) => {
    if (!window.confirm(`¿Eliminar ${prod.nombre}?`)) return

    try {
      const url = prod.tipo === "juego" ? `/api/juegos/${prod.id}/` : `/api/consolas/${prod.id}/`
      await axios.delete(url)
      cargarDatos()
    } catch (error) {
      alert("Error al eliminar")
    }
  }

  const resetForm = () => {
    setModoEdicion(false)
    setIdEdicion(null)
    setFormData({
      nombre: "",
      marca: "",
      descripcion: "",
      genero: "",
      consola_categoria: "",
      stock: 0,
      precio: 0,
      imagen: null,
    })
  }

  // ==========================================
  // RENDERIZADO
  // ==========================================

  return (
    <div className={styles.container}>
      {/* HEADER */}
      <div className={styles.header}>
        <h1>🛡️ Panel de Administración</h1>
        <div className={styles.tabContainer}>
          <button
            className={`${styles.tabButton} ${activeTab === "pedidos" ? styles.active : ""}`}
            onClick={() => setActiveTab("pedidos")}
          >
            📦 Pedidos ({ordenes.length})
          </button>
          <button
            className={`${styles.tabButton} ${activeTab === "productos" ? styles.active : ""}`}
            onClick={() => setActiveTab("productos")}
          >
            🎮 Inventario
          </button>
        </div>
      </div>

      {/* --- PESTAÑA 1: PEDIDOS --- */}
      {activeTab === "pedidos" && (
        <div className={styles.section}>

          {/* Botón eliminar seleccionados */}
          {ordenes.length > 0 && (
            <button
              onClick={eliminarPedidosSeleccionados}
              className={styles.btnDelete}
              style={{ marginBottom: "15px" }}
            >
              🗑️ Eliminar Seleccionados ({seleccionados.length})
            </button>
          )}

          {/* Seleccionar todo */}
          <div style={{ display: "flex", alignItems: "center", marginBottom: "10px" }}>
            <input
              type="checkbox"
              checked={selectAll}
              onChange={toggleSelectAll}
              style={{ marginRight: "10px" }}
            />
            <strong>Seleccionar Todo</strong>
          </div>

          {ordenes.length === 0 ? (
            <p className={styles.emptyState}>No hay pedidos pendientes.</p>
          ) : (
            ordenes.map((orden) => (
              <div key={orden.id} className={styles.orderCard}>

                {/* Checkbox individual */}
                <input
                  type="checkbox"
                  checked={seleccionados.includes(orden.id)}
                  onChange={() => toggleSeleccion(orden.id)}
                  style={{ marginBottom: "10px" }}
                />

                <div className={styles.orderHeader}>
                  <div>
                    <div className={styles.orderTitle}>Orden #{orden.id}</div>
                    <div className={styles.orderDate}>
                      {new Date(orden.fecha_creacion).toLocaleString()}
                    </div>
                  </div>
                  <div className={`${styles.statusBadge} ${styles[orden.estado] || ""}`}>
                    {orden.estado}
                  </div>
                </div>

                <div className={styles.row}>
                  <div className={styles.flex1}>
                    <h4 className={styles.colorBlue}>Datos del Cliente:</h4>
                    <p><strong>👤 Nombre:</strong> {orden.nombre_cliente}</p>
                    <p><strong>📍 Dirección:</strong> {orden.direccion_envio}</p>
                    <p className={styles.fontSmall}>Usuario web: {orden.usuario_nombre}</p>
                  </div>

                  <div className={styles.flex1}>
                    <h4 className={styles.colorBlue}>Productos:</h4>
                    <ul>
                      {orden.items.map((item) => (
                        <li key={item.id}>
                          {item.cantidad} x {item.juego_nombre || item.consola_nombre}
                        </li>
                      ))}
                    </ul>
                    <h3>Total: ${orden.total}</h3>
                  </div>
                </div>

                {/* Botón eliminar individual */}
                <button
                  onClick={() => eliminarPedido(orden.id)}
                  className={styles.btnDelete}
                  style={{ marginTop: "10px" }}
                >
                  🗑️ Eliminar Pedido
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* --- PESTAÑA 2: PRODUCTOS (CRUD) --- */}
      {activeTab === "productos" && (
        <div className={styles.section}>
          <div className={styles.formCard}>
            <h3>{modoEdicion ? "Editar Producto" : "Agregar Nuevo Producto"}</h3>
            <form onSubmit={handleSubmitProducto}>
              
              <div className={styles.formGroup}>
                <label>Tipo:</label>
                <select
                  value={tipoProducto}
                  onChange={(e) => setTipoProducto(e.target.value)}
                  disabled={modoEdicion}
                  className={styles.formInput}
                >
                  <option value="juego">Videojuego</option>
                  <option value="consola">Consola</option>
                </select>
              </div>

              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label>Nombre</label>
                  <input
                    type="text"
                    name="nombre"
                    value={formData.nombre}
                    onChange={handleInputChange}
                    required
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>Precio</label>
                  <input
                    type="number"
                    name="precio"
                    value={formData.precio}
                    onChange={handleInputChange}
                    required
                  />
                </div>
                <div className={styles.formGroup}>
                  <label>Stock</label>
                  <input
                    type="number"
                    name="stock"
                    value={formData.stock}
                    onChange={handleInputChange}
                    required
                  />
                </div>
              </div>

              {tipoProducto === "consola" ? (
                <div className={styles.formRow}>
                  <div className={styles.formGroup}>
                    <label>Marca</label>
                    <input
                      type="text"
                      name="marca"
                      value={formData.marca}
                      onChange={handleInputChange}
                    />
                  </div>
                  <div className={styles.formGroup}>
                    <label>Descripción</label>
                    <textarea
                      name="descripcion"
                      value={formData.descripcion}
                      onChange={handleInputChange}
                    />
                  </div>
                </div>
              ) : (
                <div className={styles.formRow}>
                  <div className={styles.formGroup}>
                    <label>Género</label>
                    <input
                      type="text"
                      name="genero"
                      value={formData.genero}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                  <div className={styles.formGroup}>
                    <label>Consola Compatible</label>
                    <select
                      name="consola_categoria"
                      value={formData.consola_categoria}
                      onChange={handleInputChange}
                      required
                    >
                      <option value="">-- Seleccionar --</option>
                      {consolasLista.map((c) => (
                        <option key={c.id} value={c.id}>{c.nombre}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div className={styles.formGroup}>
                <label>Imagen</label>
                <input type="file" accept="image/*" onChange={handleFileChange} />
              </div>

              <div className={styles.buttonGroup}>
                <button type="submit" className={styles.btnPrimary}>
                  {modoEdicion ? "Guardar Cambios" : "Crear Producto"}
                </button>

                {modoEdicion && (
                  <button type="button" onClick={resetForm} className={styles.btnSecondary}>
                    Cancelar
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Inventario */}
          <h2 className={styles.colorBlue}>Inventario Actual</h2>
          <div className={styles.tableContainer}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Tipo</th>
                  <th>Nombre</th>
                  <th>Precio</th>
                  <th>Stock</th>
                  <th>Detalle</th>
                  <th>Acciones</th>
                </tr>
              </thead>

              <tbody>
                {productos.map((prod) => (
                  <tr key={`${prod.tipo}-${prod.id}`}>
                    <td>
                      <span className={`${styles.typeBadge} ${styles[prod.tipo]}`}>
                        {prod.tipo.toUpperCase()}
                      </span>
                    </td>
                    <td>{prod.nombre}</td>
                    <td>${prod.precio}</td>
                    <td className={prod.stock < 5 ? styles.stockLow : styles.stockNormal}>{prod.stock}</td>
                    <td>{prod.tipo === "juego" ? prod.genero : prod.marca}</td>
                    <td>
                      <button onClick={() => cargarParaEditar(prod)} className={styles.btnEdit}>✏️ Editar</button>
                      <button onClick={() => eliminarProducto(prod)} className={styles.btnDelete}>🗑️ Eliminar</button>
                    </td>
                  </tr>
                ))}
              </tbody>

            </table>
          </div>
        </div>
      )}
    </div>
  )
}

export default Vender
