import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { crearPedido } from "../services/orderService";
import useCart from "../context/useCart";
import { useAuth } from "../context/useAuth";

/**
 * CheckoutButton — Botón y flujo de finalización de compra.
 * - Verifica autenticación del usuario antes de finalizar.
 * - Envía token JWT en los headers de la petición al backend.
 * - Valida disponibilidad de stock bloqueando la compra si no hay stock.
 * - Evita compras duplicadas (control de estado de carga contra doble clic).
 * - Vacía el carrito ÚNICAMENTE cuando el backend confirma el pedido.
 * - Al concretar la compra:
 *    1. Actualiza el listado de productos desde la API (nuevo stock).
 *    2. Redirige al usuario al inicio (/).
 *    3. Cierra el modal del carrito si estaba abierto.
 */
function CheckoutButton({ onCerrarCarrito, onCompraExitosa }) {
  const {
    carrito,
    total,
    vaciarCarrito,
    hayProblemasDeStock,
    alertasStock,
  } = useCart();
  const { isAuthenticated, token } = useAuth();
  const navigate = useNavigate();

  const [cargando, setCargando] = useState(false);
  const [pedidoConfirmado, setPedidoConfirmado] = useState(null);
  const [error, setError] = useState(null);

  const handleComprar = async () => {
    // 1. Evitar compras duplicadas por doble clic o carrito vacío
    if (cargando || carrito.length === 0) return;

    // 2. Validar que no haya problemas de stock en el carrito
    if (hayProblemasDeStock) {
      setError("No podés finalizar la compra con productos sin stock disponible.");
      return;
    }

    // 3. Verificar autenticación antes de procesar
    if (!isAuthenticated || !token) {
      setError("Debés iniciar sesión para confirmar tu compra.");
      return;
    }

    setCargando(true);
    setError(null);

    // 4. Preparar payload con productos y cantidades para el backend
    const items = carrito.map((item) => ({
      product: item.id ?? item._id,
      productId: item.id ?? item._id,
      quantity: Number(item.cantidad || 1),
      cantidad: Number(item.cantidad || 1),
      name: item.name || item.nombre || "Producto Hermanos Jota",
      price: Number(item.price ?? item.precio ?? 0),
      imageUrl: item.image || item.imageUrl || item.imagen || "/images/products/sillon-copacabana.png",
    }));

    try {
      // 5. Enviar token en headers y productos/cantidades al endpoint de pedidos
      const pedidoCreado = await crearPedido({ items, total }, token);

      // 6. Vaciar carrito ÚNICAMENTE cuando la compra se confirme con éxito
      vaciarCarrito();
      setPedidoConfirmado(pedidoCreado);

      // 7. Actualizar el listado de productos de inmediato para reflejar el nuevo stock
      if (typeof onCompraExitosa === "function") {
        onCompraExitosa();
      }
      window.dispatchEvent(
        new CustomEvent("compra-finalizada", { detail: pedidoCreado })
      );

      // 8. Cerrar modal y devolver al usuario a la página de inicio
      setTimeout(() => {
        if (typeof onCerrarCarrito === "function") {
          onCerrarCarrito();
        }
        navigate("/", {
          state: {
            compraExitosa: true,
            orderId: pedidoCreado?._id || pedidoCreado?.id || "",
          },
        });
      }, 1800);
    } catch (err) {
      // 9. Mostrar errores si la compra falla
      console.error("Error al procesar la compra:", err);
      setError(
        err.message ||
        "No se pudo completar la compra. Por favor, verificá tu conexión e intentá nuevamente."
      );
    } finally {
      setCargando(false);
    }
  };

  // Vista cuando la compra fue confirmada con éxito (mientras redirige al inicio)
  if (pedidoConfirmado) {
    const orderId =
      pedidoConfirmado._id ||
      pedidoConfirmado.id ||
      pedidoConfirmado.order?._id ||
      "";
    const orderDisplay = orderId ? `#${orderId.toString().slice(-6).toUpperCase()}` : "";

    return (
      <div className="checkout-confirmado" role="alert" aria-live="polite">
        <span className="checkout-confirmado__icon" aria-hidden="true">🎉</span>
        <h4 className="checkout-confirmado__titulo">¡Compra confirmada!</h4>
        <p className="checkout-confirmado__msg">
          Tu pedido {orderDisplay} se concretó con éxito. Redirigiéndote al inicio...
        </p>
        <div className="checkout-confirmado__actions">
          <Link
            to="/"
            className="btn btn--primary btn--small checkout-confirmado__link"
            onClick={() => {
              if (onCerrarCarrito) onCerrarCarrito();
            }}
          >
            Volver al inicio ahora
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="checkout-wrapper">
      {/* Alerta si el usuario no está autenticado */}
      {!isAuthenticated && (
        <div className="checkout-auth-alert" role="alert">
          <p className="checkout-auth-alert__title">🔒 Inicio de sesión requerido</p>
          <p className="checkout-auth-alert__text">
            Para finalizar tu compra y registrar tu pedido debés iniciar sesión.
          </p>
          <button
            type="button"
            className="btn btn--outline btn--small checkout-auth-alert__btn"
            onClick={() => {
              if (onCerrarCarrito) onCerrarCarrito();
              navigate("/login");
            }}
          >
            Iniciar sesión ahora
          </button>
        </div>
      )}

      {/* Alerta si hay problemas de inventario */}
      {hayProblemasDeStock && (
        <div className="checkout-stock-alert" role="alert">
          <p className="checkout-stock-alert__title">⚠️ Stock insuficiente</p>
          <p className="checkout-stock-alert__text">
            {alertasStock.length > 0
              ? alertasStock[0]
              : "Uno o más productos no cuentan con stock suficiente. Modificá las cantidades para continuar."}
          </p>
        </div>
      )}

      {/* Mensaje de error si la compra falló */}
      {error && (
        <div className="checkout-error" role="alert">
          <p>⚠️ {error}</p>
        </div>
      )}

      {/* Botón de confirmación con prevención de doble clic y validaciones */}
      <button
        type="button"
        className={`btn btn--primary btn--checkout ${
          !isAuthenticated || hayProblemasDeStock ? "btn--checkout-blocked" : ""
        }`}
        onClick={handleComprar}
        disabled={cargando || carrito.length === 0 || !isAuthenticated || hayProblemasDeStock}
        aria-busy={cargando}
        title={
          !isAuthenticated
            ? "Iniciá sesión para confirmar la compra"
            : hayProblemasDeStock
            ? "Stock insuficiente en el carrito"
            : "Confirmar compra"
        }
      >
        {cargando
          ? "Procesando compra…"
          : !isAuthenticated
          ? "Iniciá sesión para comprar"
          : hayProblemasDeStock
          ? "Compra bloqueada (sin stock)"
          : "Confirmar compra"}
      </button>
    </div>
  );
}

export default CheckoutButton;
