import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { GoogleOAuthProvider } from '@react-oauth/google'; // <--- 1. IMPORTAR ESTO

import App from './App.jsx'
import './index.css'

// 2. ¡IMPORTANTE! PEGA AQUÍ TU "ID DE CLIENTE" QUE COPIASTE DE GOOGLE
const GOOGLE_CLIENT_ID = "755339127458-jao55ek870qo2r715pq6t3joeecqsi9u.apps.googleusercontent.com"; 

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {/* 3. ENVOLVER TODO CON EL PROVIDER DE GOOGLE */}
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </GoogleOAuthProvider>
  </React.StrictMode>,
)