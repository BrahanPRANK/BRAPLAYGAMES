// Checkout.jsx
import { useState } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const stripePromise = loadStripe('pk_test_51SVWTeDrBf6WvNNZPjtbBh3cLbdjHAm8kUDOLQ3SF4Jq7gyOAaIFzx09TGBmYaeljc4Ggga5GnG69naIn5SzIEou00qhISvzpj');

// ======== ESTILOS PROFESIONALES ========
const containerStyle = {
    maxWidth: '460px',
    margin: '40px auto',
    padding: '35px',
    background: 'linear-gradient(145deg, #1a1a1a, #202020)',
    borderRadius: '12px',
    boxShadow: '0 0 25px rgba(0,0,0,0.5)',
    border: '1px solid #2c2c2c',
    color: '#696969ff',
    fontFamily: 'Inter, sans-serif'
};

const titleStyle = {
    textAlign: 'center',
    color: '#00c8ff',
    fontWeight: 'bold',
    marginBottom: '25px',
    fontSize: '1.6rem',
    textShadow: '0 0 6px rgba(0, 200, 255, 0.4)'
};

const sectionTitleStyle = {
    color: '#e0e0e0',
    fontSize: '1.2rem',
    marginBottom: '15px',
    borderLeft: '4px solid #00c8ff',
    paddingLeft: '10px',
    fontWeight: '600'
};

const labelStyle = {
    display: 'block',
    marginBottom: '6px',
    color: '#bfbfbf',
    fontSize: '0.95rem',
    fontWeight: '500'
};

const inputStyle = {
    width: '100%',
    padding: '12px',
    marginBottom: '15px',
    border: '1px solid #444',
    borderRadius: '6px',
    backgroundColor: '#2b2b2b',
    color: '#e0e0e0',
    outline: 'none',
    fontSize: '0.95rem',
    transition: '0.2s border'
};

const textAreaStyle = {
    ...inputStyle,
    resize: 'none',
    height: '80px'
};

const cardElementWrapper = {
    padding: '12px',
    borderRadius: '6px',
    background: '#2b2b2b',
    border: '1px solid #444',
    marginBottom: '20px'
};

const errorStyle = {
    color: '#ff6b6b',
    textAlign: 'center',
    marginBottom: '12px',
    fontSize: '0.95rem'
};

const buttonStyle = {
    width: '100%',
    padding: '14px',
    background: '#00c8ff',
    border: 'none',
    borderRadius: '6px',
    color: '#111',
    fontSize: '1.1rem',
    fontWeight: '700',
    cursor: 'pointer',
    marginTop: '10px',
    letterSpacing: '0.5px',
    boxShadow: '0 0 12px rgba(0,200,255,0.4)',
    transition: '0.25s transform, 0.25s background'
};

const buttonDisabledStyle = {
    ...buttonStyle,
    background: '#555',
    cursor: 'not-allowed',
    boxShadow: 'none'
};
// ========================================

const FormularioPago = () => {
  const stripe = useStripe();
  const elements = useElements();
  const navigate = useNavigate();

  const [error, setError] = useState(null); 
  const [procesando, setProcesando] = useState(false);

  const [nombreCliente, setNombreCliente] = useState('');
  const [direccionEnvio, setDireccionEnvio] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);

    if (!nombreCliente.trim() || !direccionEnvio.trim()) {
        setError("Por favor completa todos los datos.");
        return;
    }

    setProcesando(true);

    if (!stripe || !elements) {
      setProcesando(false);
      return;
    }

    const token = localStorage.getItem('access_token');
    let orderId = null;

    try {
      const urlCrearPago = 'http://127.0.0.1:8000/api/pagar/';

      const payload = {
        nombre_cliente: nombreCliente,
        direccion_envio: direccionEnvio
      };

      const response = await axios.post(urlCrearPago, payload, {
        headers: { Authorization: `Bearer ${token}` }
      });

      const clientSecret = response.data.clientSecret;
      orderId = response.data.order_id;

      const result = await stripe.confirmCardPayment(clientSecret, {
        payment_method: { card: elements.getElement(CardElement) }
      });

      if (result.error) {
        setError(result.error.message);
        setProcesando(false);
      } else {
        if (result.paymentIntent.status === 'succeeded') {
          try {
            const urlFinalizar = 'http://127.0.0.1:8000/api/finalizar-orden/';
            await axios.post(
                urlFinalizar,
                { order_id: orderId },
                { headers: { Authorization: `Bearer ${token}` } }
            );

            alert("✅ ¡Pago realizado con éxito! Gracias por tu compra.");
            navigate('/');
          } catch (e) {
            alert("⚠️ El pago fue exitoso, pero hubo un error al finalizar la orden. ID: " + orderId);
            navigate('/carrito');
          }
        }
        setProcesando(false);
      }
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || "Hubo un error en el pago.");
      setProcesando(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={containerStyle}>

      <h1 style={titleStyle}>Pago Seguro</h1>

      <h2 style={sectionTitleStyle}>📦 Datos de Envío</h2>

      <label style={labelStyle}>Nombre Completo</label>
      <input
        type="text"
        value={nombreCliente}
        onChange={(e) => setNombreCliente(e.target.value)}
        style={inputStyle}
        placeholder="Ej: Juan Pérez"
        required
      />

      <label style={labelStyle}>Dirección de Envío</label>
      <textarea
        value={direccionEnvio}
        onChange={(e) => setDireccionEnvio(e.target.value)}
        style={textAreaStyle}
        placeholder="Ej: Calle 123, Ciudad"
        required
      />

      <h2 style={sectionTitleStyle}>💳 Datos de Pago</h2>

      <div style={cardElementWrapper}>
        <CardElement
          options={{
            style: {
              base: {
                fontSize: '16px',
                color: '#e0e0e0',
                '::placeholder': { color: '#777' }
              },
              invalid: { color: '#ff6b6b' }
            }
          }}
        />
      </div>

      {error && <div style={errorStyle}>{error}</div>}

      <button
        type="submit"
        disabled={!stripe || procesando || !nombreCliente.trim() || !direccionEnvio.trim()}
        style={
          !stripe || procesando || !nombreCliente.trim() || !direccionEnvio.trim()
            ? buttonDisabledStyle
            : buttonStyle
        }
        onMouseEnter={(e) => {
          if (stripe && !procesando && nombreCliente.trim() && direccionEnvio.trim()) {
            e.target.style.transform = 'scale(1.03)';
          }
        }}
        onMouseLeave={(e) => (e.target.style.transform = 'scale(1)')}
      >
        {procesando ? "Procesando..." : "Confirmar y Pagar"}
      </button>
    </form>
  );
};

function Checkout() {
  return (
    <div style={{ marginTop: '40px' }}>
      <Elements stripe={stripePromise}>
        <FormularioPago />
      </Elements>
    </div>
  );
}

export default Checkout;
