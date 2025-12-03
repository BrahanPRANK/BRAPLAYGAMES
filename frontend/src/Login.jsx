import { useState } from 'react'
import axios from 'axios'
import { useNavigate, Link } from 'react-router-dom'
import { GoogleLogin } from '@react-oauth/google'; 

function Login() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const navigate = useNavigate()

  // --- Función auxiliar para guardar sesión ---
  const guardarSesion = (data) => {
    localStorage.setItem('access_token', data.access)
    localStorage.setItem('refresh_token', data.refresh)
    
    // AQUÍ ESTABA EL PROBLEMA:
    // Guardamos 'es_admin' tal cual lo envía el Backend nuevo
    localStorage.setItem('es_admin', data.es_admin) 
    
    // Guardamos el usuario también por si acaso
    localStorage.setItem('username', data.username)

    alert(`¡Bienvenido ${data.username}!`)
    navigate('/') 
    window.location.reload() // Recargar para que App.jsx lea el nuevo permiso
  }

  // --- 1. Lógica para Login Normal ---
  const handleLogin = async (e) => {
    e.preventDefault()
    try {
      const response = await axios.post('http://127.0.0.1:8000/api/token/', {
        username,
        password
      })
      console.log("Respuesta del Login:", response.data) // Para depurar
      guardarSesion(response.data)
    } catch (error) {
      alert("Usuario o contraseña incorrectos")
      console.error(error)
    }
  }

  // --- 2. Lógica para Login con Google ---
  const handleGoogleSuccess = async (credentialResponse) => {
    try {
      const response = await axios.post('http://127.0.0.1:8000/api/google-login/', {
        token: credentialResponse.credential
      })
      guardarSesion(response.data)
    } catch (error) {
      console.error("Error Login Google:", error)
      alert("Hubo un error al iniciar sesión con Google.")
    }
  }

  return (
    <div style={{ maxWidth: '400px', margin: '50px auto', padding: '30px', border: '1px solid #333', borderRadius: '10px', boxShadow: '0 4px 15px rgba(0,0,0,0.3)', backgroundColor: '#1e1e1e', color: '#e0e0e0', fontFamily: 'Arial, sans-serif' }}>
      <h2 style={{ textAlign: 'center', marginBottom: '20px', color: '#fff' }}>Iniciar Sesión</h2>
      
      <form onSubmit={handleLogin}>
        <div style={{ marginBottom: '15px' }}>
          <label>Usuario:</label><br/>
          <input 
            type="text" 
            value={username} 
            onChange={(e) => setUsername(e.target.value)} 
            style={{ width: '100%', padding: '10px', marginTop: '5px', borderRadius: '5px', border: '1px solid #444', backgroundColor: '#2c2c2c', color: 'white' }}
          />
        </div>
        <div style={{ marginBottom: '15px' }}>
          <label>Contraseña:</label><br/>
          <input 
            type="password" 
            value={password} 
            onChange={(e) => setPassword(e.target.value)} 
            style={{ width: '100%', padding: '10px', marginTop: '5px', borderRadius: '5px', border: '1px solid #444', backgroundColor: '#2c2c2c', color: 'white' }}
          />
        </div>
        <button type="submit" style={{ width: '100%', padding: '10px', backgroundColor: '#27ae60', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold', fontSize: '1rem' }}>
          Entrar
        </button>
      </form>

      <div style={{ display: 'flex', alignItems: 'center', margin: '25px 0' }}>
         <div style={{ flex: 1, height: '1px', background: '#444' }}></div>
         <span style={{ padding: '0 10px', color: '#888', fontSize: '0.9rem' }}>O continúa con</span>
         <div style={{ flex: 1, height: '1px', background: '#444' }}></div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'center' }}>
         <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={() => console.log('Falló el inicio de sesión con Google')}
            useOneTap
            theme="filled_blue" 
            shape="pill"
         />
      </div>
      
      <p style={{ textAlign: 'center', marginTop: '20px', fontSize: '0.9rem' }}>
         ¿No tienes cuenta? <Link to="/registro" style={{ color: '#3498db', textDecoration: 'none' }}>Regístrate aquí</Link>
      </p>
    </div>
  )
}

export default Login