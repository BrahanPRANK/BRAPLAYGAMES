import { useEffect, useState } from 'react'
import { Routes, Route, Link, useNavigate, useParams } from 'react-router-dom'
import axios from 'axios'
import Login from './Login'
import Carrito from './Carrito'
import Checkout from './Checkout'
import Registro from './Registro'
import Vender from './Vender'
import './App.css' // ¡Importante importar el CSS!

// --- CONFIGURACIÓN AXIOS ---
axios.defaults.baseURL = 'http://127.0.0.1:8000'

axios.interceptors.request.use(config => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ==============================================
// 1. COMPONENTE DE DETALLE Y RESEÑAS
// ==============================================
function DetalleProducto() {
  const { tipo, id } = useParams();
  const navigate = useNavigate();
  const [producto, setProducto] = useState(null);
  const [resenas, setResenas] = useState([]);

  // Formulario
  const [nuevoComentario, setNuevoComentario] = useState("");
  const [calificacion, setCalificacion] = useState(5);
  const [editandoId, setEditandoId] = useState(null);
  const [loading, setLoading] = useState(true);

  const currentUser = localStorage.getItem('username');

  const fetchDatos = async () => {
    try {
      const endpoint = tipo === 'juego' ? `/api/juegos/${id}/` : `/api/consolas/${id}/`;
      const prodRes = await axios.get(endpoint);
      setProducto(prodRes.data);

      const filtroResena = tipo === 'juego' ? `?juego=${id}` : `?consola=${id}`;
      const resenasRes = await axios.get(`/api/resenas/${filtroResena}`);
      setResenas(resenasRes.data);
    } catch (error) {
      console.error("Error cargando detalles", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDatos();
  }, [tipo, id]);

  const enviarResena = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        calificacion: calificacion,
        comentario: nuevoComentario,
        juego: tipo === 'juego' ? id : null,
        consola: tipo === 'consola' ? id : null
      };

      if (editandoId) {
        await axios.put(`/api/resenas/${editandoId}/`, payload);
        alert("¡Reseña actualizada!");
        setEditandoId(null);
      } else {
        await axios.post('/api/resenas/', payload);
        alert("¡Reseña publicada!");
      }

      setNuevoComentario("");
      setCalificacion(5);
      fetchDatos();

    } catch (error) {
      console.error(error);
      alert("Error al enviar. Verifica tu sesión.");
    }
  };

  const cargarEdicion = (resena) => {
    setEditandoId(resena.id);
    setNuevoComentario(resena.comentario);
    setCalificacion(resena.calificacion);
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
  };

  const eliminarResena = async (resenaId) => {
    if (!window.confirm("¿Eliminar reseña?")) return;
    try {
      await axios.delete(`/api/resenas/${resenaId}/`);
      fetchDatos();
    } catch (error) {
      alert("Error al eliminar");
    }
  };

  const cancelarEdicion = () => {
    setEditandoId(null);
    setNuevoComentario("");
    setCalificacion(5);
  }

  const agregarAlCarrito = async () => {
    try {
      const payload = tipo === 'juego' ? { juego_id: id } : { consola_id: id };
      await axios.post('/api/carrito/agregar/', { ...payload, cantidad: 1 });
      alert("Agregado al carrito 🛒");
    } catch (error) {
      alert("Error al agregar. Inicia sesión primero.");
    }
  };

  if (loading) return <div className="loading">Cargando...</div>;
  if (!producto) return <div className="error">Producto no encontrado</div>;

  return (
    <div className="content-container"> {/* Contenedor interno para detalles */}
      <button onClick={() => navigate(-1)} className="btn btn-secondary" style={{ marginBottom: '20px' }}>← Volver</button>

      {/* SECCIÓN SUPERIOR: DETALLE (Usamos flexbox responsive) */}
      <div style={{ display: 'flex', gap: '40px', flexWrap: 'wrap', backgroundColor: '#1e1e1e', padding: '30px', borderRadius: '12px' }} className="detail-container">
        <div style={{ flex: '1 1 300px' }}>
          {producto.imagen ? (
            <img src={producto.imagen} alt={producto.nombre} style={{ width: '100%', borderRadius: '8px', maxHeight: '400px', objectFit: 'cover' }} />
          ) : (
            <div className="no-image">Sin Imagen</div>
          )}
        </div>

        <div style={{ flex: '1 1 300px' }}>
          <h1 style={{ fontSize: '2.5rem', marginBottom: '10px', color: 'var(--primary-blue)' }}>{producto.nombre}</h1>
          <h3 style={{ color: '#aaa' }}>{producto.marca || producto.consola_nombre}</h3>

          <div style={{ fontSize: '1.5rem', color: '#FFD700', margin: '15px 0' }}>
            {'★'.repeat(Math.round(producto.promedio_calificacion))}
            <span style={{ color: '#888', fontSize: '1rem', marginLeft: '10px' }}>
              ({producto.promedio_calificacion} / 5) - {producto.cantidad_resenas} opiniones
            </span>
          </div>

          <p style={{ fontSize: '1.1rem', lineHeight: '1.6', color: '#ddd', marginBottom: '20px' }}>{producto.descripcion || `Categoría: ${producto.genero}`}</p>
          <h2 style={{ color: '#fff', margin: '20px 0', fontSize: '2rem' }}>${producto.precio}</h2>
          <p style={{color: producto.stock > 0 ? '#4caf50' : '#f44336'}}>Stock disponible: {producto.stock}</p>

          <button onClick={agregarAlCarrito} className="btn" style={{ marginTop: '20px', width: '100%' }}>
            Añadir al Carrito 🛒
          </button>
        </div>
      </div>

      {/* SECCIÓN RESEÑAS */}
      <div style={{ marginTop: '50px' }}>
        <h2 style={{ borderBottom: '1px solid #333', paddingBottom: '10px', color: 'var(--primary-blue)' }}>Reseñas de Jugadores</h2>

        {/* FORMULARIO */}
        <div style={{ backgroundColor: '#181818', padding: '25px', borderRadius: '12px', marginTop: '20px', border: editandoId ? '1px solid var(--primary-blue)' : 'none' }}>
          <h4 style={{marginBottom: '15px'}}>{editandoId ? "Editar tu opinión" : "Deja tu opinión"}</h4>
          <form onSubmit={enviarResena}>
            <div style={{ marginBottom: '15px' }}>
              <label style={{marginRight: '10px'}}>Calificación: </label>
              <select
                value={calificacion}
                onChange={(e) => setCalificacion(Number(e.target.value))}
                className="modern-input"
              >
                <option value="5">★★★★★ (Excelente)</option>
                <option value="4">★★★★ (Muy bueno)</option>
                <option value="3">★★★ (Regular)</option>
                <option value="2">★★ (Malo)</option>
                <option value="1">★ (Terrible)</option>
              </select>
            </div>
            <textarea
              rows="3"
              placeholder="¿Qué te pareció este juego?"
              value={nuevoComentario}
              onChange={(e) => setNuevoComentario(e.target.value)}
              className="modern-input"
              style={{ width: '100%', marginBottom: '15px', resize: 'vertical' }}
              required
            />
            <button type="submit" className="btn">
              {editandoId ? "Actualizar Reseña" : "Publicar Reseña"}
            </button>

            {editandoId && (
              <button type="button" onClick={cancelarEdicion} className="btn btn-secondary" style={{ marginLeft: '10px' }}>
                Cancelar
              </button>
            )}
          </form>
        </div>

        {/* LISTA RESEÑAS */}
        <div style={{ marginTop: '30px' }}>
          {resenas.length === 0 ? (
            <p style={{ color: '#777', fontStyle: 'italic' }}>Aún no hay reseñas. ¡Sé el primero en opinar!</p>
          ) : (
            resenas.map(resena => (
              <div key={resena.id} style={{ borderBottom: '1px solid #333', padding: '20px 0', backgroundColor: editandoId === resena.id ? '#2a2a2a' : 'transparent', borderRadius: '5px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <strong style={{ color: 'var(--primary-blue)', fontSize: '1.1rem' }}>{resena.usuario_nombre}</strong>
                    <span style={{ color: '#FFD700', marginLeft: '10px' }}>{'★'.repeat(resena.calificacion)}</span>
                  </div>

                  {currentUser === resena.usuario_nombre && (
                    <div>
                      <button onClick={() => cargarEdicion(resena)} className="btn-secondary" style={{ fontSize: '0.8rem', padding: '4px 8px', marginRight: '5px' }}>Editar</button>
                      <button onClick={() => eliminarResena(resena.id)} className="btn-secondary" style={{ fontSize: '0.8rem', padding: '4px 8px', borderColor: '#cf6679', color: '#cf6679' }}>Eliminar</button>
                    </div>
                  )}
                </div>
                <p style={{ marginTop: '8px', color: '#ccc', lineHeight: '1.5' }}>{resena.comentario}</p>
                <small style={{ color: '#555' }}>Publicado el: {new Date(resena.fecha).toLocaleDateString()}</small>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

// ==============================================
// 2. COMPONENTE HOME (CORREGIDO COMPLETO)
// ==============================================
function Home() {
  const [juegos, setJuegos] = useState([]);

  // Consolas filtradas para la lista abajo
  const [consolas, setConsolas] = useState([]);

  // TODAS las consolas para el SELECT (aquí está la solución)
  const [consolasFiltro, setConsolasFiltro] = useState([]);

  const [filtroGenero, setFiltroGenero] = useState("");
  const [filtroConsola, setFiltroConsola] = useState("");
  const [busqueda, setBusqueda] = useState("");

  const navigate = useNavigate();

  // ⬅️ Cargar TODAS las consolas una sola vez (para el SELECT)
  useEffect(() => {
    axios.get('/api/consolas/')
      .then(res => setConsolasFiltro(res.data))
      .catch(err => console.error(err));
  }, []);

  // Ejecutar filtros dinámicos
  useEffect(() => {
    cargarJuegos();
    cargarConsolas();
  }, [filtroGenero, filtroConsola, busqueda]);

  // 🔥 CARGAR JUEGOS con búsqueda + filtros
  const cargarJuegos = () => {
    let url = '/api/juegos/?';

    if (filtroGenero) url += `genero=${filtroGenero}&`;
    if (filtroConsola) url += `consola_categoria=${filtroConsola}&`;
    if (busqueda) url += `search=${busqueda}&`;

    axios.get(url)
      .then(res => setJuegos(res.data))
      .catch(err => console.error(err));
  };

  // 🔥 CARGAR CONSOLAS para la LISTA (no afecta el SELECT)
  const cargarConsolas = () => {
    let url = '/api/consolas/?';

    if (busqueda) url += `search=${busqueda}&`;

    axios.get(url)
      .then(res => setConsolas(res.data))
      .catch(err => console.error(err));
  };

  const verDetalle = (tipo, id) => {
    navigate(`/producto/${tipo}/${id}`);
  };

  const renderEstrellas = (calificacion, cantidad) => {
    const estrellas = Math.round(calificacion || 0);
    return (
      <div style={{ color: '#FFD700', fontSize: '0.9rem', margin: '5px 0' }}>
        {'★'.repeat(estrellas)} <span style={{ color: '#666' }}>({cantidad || 0})</span>
      </div>
    );
  };

  return (
    <div className="content-container">
      <div style={{ textAlign: 'center', marginBottom: '40px', marginTop: '20px' }}>
        <h1 style={{ color: 'var(--primary-blue)', fontSize: '3rem', textTransform: 'uppercase', letterSpacing: '2px', textShadow: '0 0 15px rgba(0,229,255,0.3)' }}>
          GameStore Pro
        </h1>
        <p style={{ color: '#888' }}>Encuentra tu próxima aventura</p>
      </div>

      {/* 🔍 BARRA DE BÚSQUEDA EN TIEMPO REAL */}
      <div className="filter-container">
        <input
          type="text"
          placeholder="Buscar juego o consola..."
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          className="modern-input"
          style={{ width: '200px' }}
        />

        <select
          className="modern-input"
          value={filtroGenero}
          onChange={(e) => setFiltroGenero(e.target.value)}
        >
          <option value="">Todos los Géneros</option>
          <option value="Accion">Acción</option>
          <option value="Aventura">Aventura</option>
          <option value="Deportes">Deportes</option>
          <option value="RPG">RPG</option>
        </select>

        {/* ✔️ AHORA EL SELECT DE CONSOLAS SIEMPRE TIENE TODAS LAS CONSOLAS */}
        <select
          className="modern-input"
          value={filtroConsola}
          onChange={(e) => setFiltroConsola(e.target.value)}
        >
          <option value="">Todas las Consolas</option>
          {consolasFiltro.map(c => (
            <option key={c.id} value={c.id}>{c.nombre}</option>
          ))}
        </select>
      </div>

      {/* 🎮 JUEGOS */}
      <h3 style={{ marginBottom: '15px', borderLeft: '4px solid var(--primary-blue)', paddingLeft: '10px' }}>Juegos Disponibles</h3>
      <div className="grid-container">
        {juegos.map((juego) => (
          <div key={juego.id} className="product-card" onClick={() => verDetalle('juego', juego.id)}>
            {juego.imagen ? (
              <img src={juego.imagen} alt="cover" className="product-img" />
            ) : (
              <div className="product-img" style={{ background: '#333', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Sin Img</div>
            )}

            <h4 className="product-title">{juego.nombre}</h4>
            {renderEstrellas(juego.promedio_calificacion, juego.cantidad_resenas)}

            <div style={{ marginTop: 'auto' }}>
              <p style={{ color: '#888', fontSize: '0.85rem', marginBottom: '5px' }}>
                {juego.consola_nombre} | {juego.genero}
              </p>
              <p className="product-price">${juego.precio}</p>
            </div>
          </div>
        ))}
      </div>

      {/* 🎮 CONSOLAS */}
      <h3 style={{ marginTop: '60px', marginBottom: '15px', borderLeft: '4px solid #bb86fc', paddingLeft: '10px' }}>Consolas</h3>
      <div className="grid-container">
        {consolas.map((consola) => (
          <div
            key={consola.id}
            className="product-card"
            style={{ borderColor: 'rgba(187, 134, 252, 0.2)' }}
            onClick={() => verDetalle('consola', consola.id)}
          >
            {consola.imagen ? (
              <img src={consola.imagen} alt="consola" className="product-img" />
            ) : (
              <div className="product-img" style={{ background: '#333', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Sin Img</div>
            )}
            <h4 className="product-title">{consola.nombre}</h4>
            {renderEstrellas(consola.promedio_calificacion, consola.cantidad_resenas)}
            <p className="product-price" style={{ color: '#bb86fc' }}>${consola.precio}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

// ==============================================
// 3. COMPONENTE FOOTER NUEVO
// ==============================================
function Footer() {
    return (
        <footer className="footer">
            <div className="footer-content">
                <div style={{textAlign: 'left', marginBottom: '20px'}}>
                    <h2 style={{color: 'var(--primary-blue)'}}>BraPlayGames</h2>
                    <p>Tu tienda de confianza.</p>
                </div>
                <div style={{textAlign: 'right'}}>
                    <p>&copy; 2024 BraPlayGames. Todos los derechos reservados.</p>
                    <p style={{fontSize: '0.8rem'}}>Lima, Perú</p>
                </div>
            </div>
        </footer>
    )
}

// ==============================================
// 4. COMPONENTE PRINCIPAL APP
// ==============================================
function App() {
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('access_token');
    const username = localStorage.getItem('username');
    if (token && username) {
      setUser(username);
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('username');
    setUser(null);
    navigate('/login');
  };

  return (
    <div className="app-container">
      <nav className="navbar">
        <div className="logo">
           BraPlay<span style={{color:'#fff'}}>Games</span>
        </div>
        <div className="nav-links">
          <Link to="/" className="nav-link">Inicio</Link>
          <Link to="/carrito" className="nav-link">Carrito 🛒</Link>

          {user ? (
            <>
              {/* Badge de usuario con estilo CSS */}
              <span className="user-badge">
                 Hola, {user}
              </span>
              <Link to="/vender" className="nav-link">Vender</Link>
              <span onClick={handleLogout} className="nav-link logout-btn">Salir</span>
            </>
          ) : (
            <Link to="/login" className="nav-link">Iniciar Sesión</Link>
          )}
        </div>
      </nav>

      {/* --- AQUÍ ESTÁ EL CAMBIO CLAVE --- */}
      {/* main-wrapper centra todo el contenido y evita la pantalla vacía a los lados */}
      <div className="main-wrapper">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login setUser={setUser} />} />
          <Route path="/registro" element={<Registro />} />
          <Route path="/carrito" element={<Carrito />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/vender" element={<Vender />} />
          <Route path="/producto/:tipo/:id" element={<DetalleProducto />} />
        </Routes>
      </div>
      {/* ---------------------------------- */}

      <Footer />
    </div>
  )
}

export default App