import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { obtenerMisPedidos } from "../services/orderService";
import { useAuth } from "../context/useAuth";

/**
 * Formatea una fecha ISO a string legible en español sin impurezas en render.
 * @param {string} fechaIso
 * @returns {string}
 */
function formatearFecha(fechaIso) {
  if (!fechaIso) return "—";
  try {
    return new Date(fechaIso).toLocaleDateString("es-AR", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return fechaIso;
  }
}

/**
 * Página /mis-pedidos — Historial de pedidos del usuario autenticado.
 * - Conecta con el endpoint protegido de pedidos.
 * - Muestra fecha de compra, productos comprados, cantidades y total.
 * - Maneja estados de carga, error y usuario sin pedidos.
 */
function MisPedidos() {
  useEffect(() => {
    document.title = "Mis pedidos | Hermanos Jota";
  }, []);

  const { user, token, isAuthenticated, authLoading } = useAuth();
  const [pedidos, setPedidos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelado = false;

    // Si aún está verificando la sesión en AuthContext, esperar
    if (authLoading) return;

    // Si no está autenticado, no intentar cargar
    if (!isAuthenticated || !token) {
      setCargando(false);
      return;
    }

    async function cargarPedidos() {
      setCargando(true);
      setError(null);
      try {
        const data = await obtenerMisPedidos(token);
        if (!cancelado) {
          setPedidos(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (!cancelado) {
          setError(
            err.message || "No se pudieron obtener tus pedidos del servidor."
          );
        }
      } finally {
        if (!cancelado) {
          setCargando(false);
        }
      }
    }

    cargarPedidos();

    return () => {
      cancelado = true;
    };
  }, [isAuthenticated, token, authLoading]);

  /* ── 1. Caso: Usuario no autenticado ───────────────────────────────── */
  if (!authLoading && !isAuthenticated) {
    return (
      <section className="mis-pedidos-page container">
        <h1 className="mis-pedidos-page__title">Mis pedidos</h1>
        <div className="mis-pedidos-page__empty">
          <span className="mis-pedidos-page__empty-icon" aria-hidden="true">🔒</span>
          <h2>Iniciá sesión para ver tus compras</h2>
          <p>Para consultar el historial y estado de tus pedidos debés ingresar con tu cuenta.</p>
          <Link to="/login" className="btn btn--primary">
            Iniciar sesión
          </Link>
        </div>
      </section>
    );
  }

  /* ── 2. Caso: Estado de Carga ───────────────────────────────────────── */
  if (cargando || authLoading) {
    return (
      <section className="mis-pedidos-page container">
        <h1 className="mis-pedidos-page__title">Mis pedidos</h1>
        <div className="mis-pedidos-page__loading">
          <span className="spinner" aria-hidden="true">⏳</span>
          <p>Cargando tus pedidos…</p>
        </div>
      </section>
    );
  }

  /* ── 3. Caso: Manejo de Errores ─────────────────────────────────────── */
  if (error) {
    return (
      <section className="mis-pedidos-page container">
        <h1 className="mis-pedidos-page__title">Mis pedidos</h1>
        <div className="mis-pedidos-page__error" role="alert">
          <p>⚠️ {error}</p>
          <button
            type="button"
            className="btn btn--outline btn--small"
            onClick={() => window.location.reload()}
          >
            Reintentar
          </button>
        </div>
      </section>
    );
  }

  /* ── 4. Caso: Usuario sin pedidos registrados ───────────────────────── */
  if (pedidos.length === 0) {
    return (
      <section className="mis-pedidos-page container mis-pedidos-page--empty">
        <h1 className="mis-pedidos-page__title">Mis pedidos</h1>
        <div className="mis-pedidos-page__empty">
          <span className="mis-pedidos-page__empty-icon" aria-hidden="true">📦</span>
          <h2>Todavía no tenés pedidos</h2>
          <p>¡Explorá nuestro catálogo y descubrí las piezas exclusivas de Hermanos Jota!</p>
          <Link to="/productos" className="btn btn--primary">
            Explorar catálogo
          </Link>
        </div>
      </section>
    );
  }

  /* ── 5. Vista de Pedidos del Usuario ────────────────────────────────── */
  return (
    <section className="mis-pedidos-page container">
      <div className="mis-pedidos-page__top">
        <div>
          <h1 className="mis-pedidos-page__title">Mis pedidos</h1>
          {user?.name && (
            <p className="mis-pedidos-page__subtitle">
              Historial de compras de <strong>{user.name}</strong>
            </p>
          )}
        </div>
        <p className="mis-pedidos-page__count">
          {pedidos.length} pedido{pedidos.length !== 1 ? "s" : ""} registrado{pedidos.length !== 1 ? "s" : ""}
        </p>
      </div>

      <ul className="pedidos-list">
        {pedidos.map((pedido) => {
          const id = pedido._id || pedido.id || "—";
          const codigoCorto = id.toString().slice(-6).toUpperCase();
          const fechaTexto = formatearFecha(pedido.createdAt || pedido.fecha);
          const estado = (pedido.status || pedido.estado || "confirmado").toLowerCase();
          const items = pedido.items || pedido.productos || [];

          return (
            <li key={id} className="pedido-card">
              {/* Cabecera del pedido: ID, Fecha y Estado */}
              <div className="pedido-card__header">
                <span className="pedido-card__id">Pedido #{codigoCorto}</span>
                <time className="pedido-card__fecha" dateTime={pedido.createdAt}>
                  {fechaTexto}
                </time>
                <span
                  className={`pedido-card__estado pedido-card__estado--${estado.replace(/\s+/g, "-")}`}
                >
                  {pedido.status || pedido.estado || "Confirmado"}
                </span>
              </div>

              {/* Lista de productos comprados con cantidades y precios */}
              <ul className="pedido-card__items">
                {items.map((item, idx) => {
                  const nombre =
                    item.name ||
                    item.nombre ||
                    item.product?.name ||
                    "Pieza de diseño";
                  const precio = Number(
                    item.price !== undefined
                      ? item.price
                      : item.precio || item.product?.price || 0
                  );
                  const cantidad = Number(
                    item.quantity !== undefined ? item.quantity : item.cantidad || 1
                  );
                  const imagen =
                    item.imageUrl ||
                    item.image ||
                    item.imagen ||
                    item.product?.imageUrl ||
                    "/images/products/sillon-copacabana.png";
                  const subtotalItem = precio * cantidad;

                  return (
                    <li key={idx} className="pedido-item">
                      <div className="pedido-item__info">
                        <img
                          src={imagen}
                          alt={nombre}
                          className="pedido-item__image"
                          onError={(e) => {
                            e.target.src = "/images/products/sillon-copacabana.png";
                          }}
                        />
                        <div>
                          <span className="pedido-item__nombre">{nombre}</span>
                          <span className="pedido-item__detalle">
                            {cantidad} {cantidad === 1 ? "unidad" : "unidades"} × ${precio.toLocaleString("es-AR")}
                          </span>
                        </div>
                      </div>
                      <span className="pedido-item__subtotal">
                        ${subtotalItem.toLocaleString("es-AR")}
                      </span>
                    </li>
                  );
                })}
              </ul>

              {/* Pie del pedido: Total */}
              <div className="pedido-card__footer">
                <span className="pedido-card__total-label">Total abonado:</span>
                <strong className="pedido-card__total">
                  ${Number(pedido.total || 0).toLocaleString("es-AR")}
                </strong>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default MisPedidos;
