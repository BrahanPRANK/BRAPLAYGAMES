import { useState } from 'react'
import axios from 'axios'
import { useNavigate, Link } from 'react-router-dom'
import { GoogleLogin } from '@react-oauth/google'; // <--- Librería real

function Registro() {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
  })
  const navigate = useNavigate()

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  // --- 1. REGISTRO NORMAL (Formulario) ---
  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      await axios.post('http://127.0.0.1:8000/api/registro/', formData)
      alert("¡Cuenta creada con éxito! Ahora inicia sesión.")
      navigate('/login')
    } catch (error) {
        console.error("Error:", error)
        if (error.response && error.response.data) {
           alert("Error: " + JSON.stringify(error.response.data))
        } else {
            alert("Ocurrió un error al registrarse.")
        }
    }
  }

  // --- 2. REGISTRO/LOGIN CON GOOGLE (Lógica Real) ---
  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      // Enviamos el token REAL de Google al backend
      const response = await axios.post('http://127.0.0.1:8000/api/google-login/', {
        token: credentialResponse.credential
      })

      // Guardamos la sesión igual que en el Login
      localStorage.setItem('access_token', response.data.access)
      localStorage.setItem('refresh_token', response.data.refresh)
      localStorage.setItem('es_vendedor', response.data.es_vendedor) // Asegúrate que tu backend mande esto
      
      alert("¡Registro con Google exitoso!")
      navigate('/') // Ir al inicio
      window.location.reload()
      
    } catch (error) {
      console.error("Error Google:", error)
      alert("Error al registrarse con Google. Revisa la consola.")
    }
  }

  return (
    <div style={{ maxWidth: '400px', margin: '50px auto', padding: '30px', boxShadow: '0 4px 15px rgba(0,0,0,0.1)', borderRadius: '12px', backgroundColor: 'white', fontFamily: 'Arial, sans-serif' }}>
      <h2 style={{ textAlign: 'center', color: '#2c3e50', marginBottom: '20px' }}>Crear Cuenta</h2>
      
      {/* FORMULARIO MANUAL */}
      <form onSubmit={handleSubmit}>
        <div style={{ marginBottom: '15px' }}>
          <label style={{ display: 'block', marginBottom: '5px', color: '#555' }}>Usuario:</label>
          <input 
            type="text" name="username" required
            value={formData.username} onChange={handleChange}
            style={{ width: '100%', padding: '10px', border: '1px solid #ddd', borderRadius: '6px', boxSizing: 'border-box' }}
          />
        </div>

        <div style={{ marginBottom: '15px' }}>
          <label style={{ display: 'block', marginBottom: '5px', color: '#555' }}>Email:</label>
          <input 
            type="email" name="email" required
            value={formData.email} onChange={handleChange}
            style={{ width: '100%', padding: '10px', border: '1px solid #ddd', borderRadius: '6px', boxSizing: 'border-box' }}
          />
        </div>

        <div style={{ marginBottom: '20px' }}>
          <label style={{ display: 'block', marginBottom: '5px', color: '#555' }}>Contraseña:</label>
          <input 
            type="password" name="password" required
            value={formData.password} onChange={handleChange}
            style={{ width: '100%', padding: '10px', border: '1px solid #ddd', borderRadius: '6px', boxSizing: 'border-box' }}
          />
        </div>

        <button type="submit" style={{ width: '100%', padding: '12px', background: '#3498db', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '16px' }}>
          Registrarse
        </button>
      </form>

      {/* --- DIVISOR --- */}
      <div style={{ display: 'flex', alignItems: 'center', margin: '25px 0' }}>
         <div style={{ flex: 1, height: '1px', background: '#eee' }}></div>
         <span style={{ padding: '0 10px', color: '#999', fontSize: '0.85rem' }}>O regístrate con</span>
         <div style={{ flex: 1, height: '1px', background: '#eee' }}></div>
      </div>

      {/* --- BOTÓN REAL DE GOOGLE --- */}
      <div style={{ display: 'flex', justifyContent: 'center' }}>
          <GoogleLogin 
            onSuccess={handleGoogleSuccess}
            onError={() => console.log('Falló el registro con Google')}
            useOneTap
            theme="outline"
            width="300" // Ajuste para que se vea del ancho del formulario
          />
      </div>

      <p style={{ textAlign: 'center', marginTop: '20px', fontSize: '0.9rem' }}>
        ¿Ya tienes cuenta? <Link to="/login" style={{ color: '#3498db', textDecoration: 'none', fontWeight: 'bold' }}>Inicia Sesión</Link>
      </p>
    </div>
  )
}

export default Registro