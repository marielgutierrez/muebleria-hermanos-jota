import { useState, useEffect, useCallback } from "react";
import "./App.css";
import { Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Carrito from "./components/Carrito";
import Inicio from "./pages/Inicio";
import Productos from "./pages/Productos";
import Contacto from "./pages/Contacto";
import ProductoDetalle from "./pages/ProductoDetalle";
import Login from "./pages/Login";
import Registro from "./pages/Registro";
import ProtectedRoute from "./components/ProtectedRoute";
import Perfil from "./pages/Perfil";
import CarritoPage from "./pages/Carrito";
import MisPedidos from "./pages/MisPedidos";
import AdminRoute from "./components/AdminRoute";
import AdminRoutes from "./routes/AdminRoutes";
import { getProductos } from "./services/productService";
import useCart from "./context/useCart";

function App() {
  const [productos, setProductos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const {
    mostrarCarrito,
    setMostrarCarrito,
    agregarAlCarrito,
    cantidadTotal,
    sincronizarConInventario,
  } = useCart();

  const cargarProductos = useCallback(async () => {
    try {
      const data = await getProductos();
      setProductos(data);
      setLoading(false);
      setError(null);
    } catch (err) {
      setError(err.message || "No se pudieron obtener los productos del servidor");
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargarProductos();
  }, [cargarProductos]);

  useEffect(() => {
    if (productos && productos.length > 0) {
      sincronizarConInventario(productos);
    }
  }, [productos, sincronizarConInventario]);

  useEffect(() => {
    const handleCompraFinalizada = () => {
      cargarProductos();
    };
    window.addEventListener("compra-finalizada", handleCompraFinalizada);
    return () => {
      window.removeEventListener("compra-finalizada", handleCompraFinalizada);
    };
  }, [cargarProductos]);

  return (
    <>
      <Navbar
        cantidadCarrito={cantidadTotal}
        onAbrirCarrito={() => setMostrarCarrito(true)}
      />

      <main style={{ minHeight: "80vh", padding: "20px 0" }}>
        {loading && <p style={{ textAlign: "center", padding: "2rem" }}>Cargando catálogo...</p>}
        {error && (
          <div
            style={{
              maxWidth: "600px",
              margin: "2rem auto",
              textAlign: "center",
              color: "#c0392b",
              padding: "1.5rem",
              border: "1px solid #f5c6cb",
              borderRadius: "8px",
              background: "#fdf7f7",
            }}
          >
            <p style={{ fontWeight: 600, fontSize: "1.05rem" }}>
              Aviso: {error}
            </p>
            <button
              onClick={() => {
                setLoading(true);
                setError(null);
                cargarProductos();
              }}
              style={{
                marginTop: "1rem",
                padding: "8px 18px",
                backgroundColor: "#2c3e50",
                color: "#fff",
                border: "none",
                borderRadius: "4px",
                cursor: "pointer",
                fontWeight: 500,
              }}
            >
              Reintentar conexión
            </button>
          </div>
        )}

        <Routes>
          <Route
            path="/"
            element={<Inicio productos={productos} onAgregar={agregarAlCarrito} />}
          />
          <Route
            path="/productos"
            element={<Productos productos={productos} onAgregar={agregarAlCarrito} />}
          />
          <Route path="/contacto" element={<Contacto />} />
          <Route
            path="/productos/:id"
            element={<ProductoDetalle productos={productos} onAgregar={agregarAlCarrito} />}
          />
          <Route path="/login" element={<Login />} />
          <Route path="/registro" element={<Registro />} />
          <Route
            path="/carrito"
            element={<CarritoPage onCompraExitosa={cargarProductos} />}
          />

          <Route element={<ProtectedRoute />}>
            <Route path="/perfil" element={<Perfil />} />
            <Route path="/mis-pedidos" element={<MisPedidos />} />
          </Route>

          <Route element={<AdminRoute />}>
            <Route
              path="/admin/*"
              element={<AdminRoutes onProductoModificado={cargarProductos} />}
            />
          </Route>
        </Routes>
      </main>

      {mostrarCarrito && (
        <Carrito
          onCerrar={() => setMostrarCarrito(false)}
          onCompraExitosa={cargarProductos}
        />
      )}

      <Footer />
    </>
  );
}

export default App;
