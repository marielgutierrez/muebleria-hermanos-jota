import { useEffect, useState } from "react";
import Hero from "../components/Hero";
import ProductList from "../components/ProductList";
import Values from "../components/Values";
import { Link, useLocation } from "react-router-dom";

function Inicio({ productos = [], onAgregar }) {
  const location = useLocation();
  const [mensajeCompra, setMensajeCompra] = useState(null);

  useEffect(() => {
    document.title = "Inicio | Hermanos Jota";
    if (location.state?.compraExitosa) {
      const orderId = location.state.orderId;
      const orderTxt = orderId ? ` #${orderId.toString().slice(-6).toUpperCase()}` : "";
      setMensajeCompra(
        `Tu pedido${orderTxt} fue procesado con éxito y el stock de productos ha sido actualizado.`
      );
      // Limpiar estado en history para evitar aviso repetido al recargar
      window.history.replaceState({}, document.title);
    }
  }, [location.state]);

  return (
    <>
      {/* Banner de confirmación de compra al redirigir al inicio */}
      {mensajeCompra && (
        <div className="container" style={{ marginTop: "1rem", marginBottom: "1rem" }}>
          <div
            className="checkout-confirmado"
            style={{
              padding: "1rem 1.5rem",
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              textAlign: "left",
              flexWrap: "wrap",
              gap: "1rem",
            }}
            role="status"
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
              <span style={{ fontSize: "1.8rem" }}>🎉</span>
              <div>
                <strong style={{ display: "block", color: "#145a32", fontSize: "1rem" }}>
                  ¡Compra concretada con éxito!
                </strong>
                <span style={{ fontSize: "0.9rem", color: "#1e8449" }}>
                  {mensajeCompra}
                </span>
              </div>
            </div>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <Link to="/mis-pedidos" className="btn btn--primary btn--small">
                Ver mis pedidos
              </Link>
              <button
                type="button"
                className="btn btn--outline btn--small"
                onClick={() => setMensajeCompra(null)}
                aria-label="Cerrar aviso"
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      )}

      <Hero
        eyebrow="Buenos Aires · Casa Taller"
        titulo={<>El redescubrimiento<br />de un arte olvidado</>}
        subtitulo="Creamos muebles que no solo sirven una función, sino que alimentan el alma. Existimos en la intersección entre herencia e innovación, donde la calidez del optimismo de los años 60 se encuentra con la conciencia de la sustentabilidad de hoy. Cada pieza cuenta una historia de artesanía que honra el pasado mientras abraza el futuro."
      >
        <Link to="/productos" className="btn btn--primary">Ver productos</Link>
        <Link to="/contacto" className="btn btn--secondary">Conocé el taller</Link>
      </Hero>
      <ProductList
        productos={productos.slice(0, 3)}
        titulo="Piezas destacadas"
        onAgregar={onAgregar}
      />
      <Values />
    </>
  );
}

export default Inicio;
