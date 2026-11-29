import { useState, useEffect, useCallback, useMemo } from "react";
import CartContext from "./CartContext";
import useModal from "./useModal";

const STORAGE_KEY = "hj_carrito";

// Lee el carrito guardado en localStorage al iniciar
function leerCarritoGuardado() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/**
 * CartProvider — envuelve la app y expone el estado global del carrito.
 * Persiste en localStorage automáticamente y valida stock contra el catálogo en tiempo real.
 */
export function CartProvider({ children }) {
  const { showAlert } = useModal();
  const [carrito, setCarrito] = useState(leerCarritoGuardado);
  const [mostrarCarrito, setMostrarCarrito] = useState(false);
  const [alertasStock, setAlertasStock] = useState([]);

  // Persistir en localStorage cada vez que el carrito cambia
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(carrito));
    } catch (err) {
      console.error("Error al persistir carrito en localStorage:", err);
    }
  }, [carrito]);

  // ── Chequeo del carrito al actualizarse el inventario ──────────────────────
  const sincronizarConInventario = useCallback((catalogo) => {
    if (!catalogo || !Array.isArray(catalogo) || catalogo.length === 0) return;

    setCarrito((prevCarrito) => {
      if (prevCarrito.length === 0) {
        setAlertasStock([]);
        return prevCarrito;
      }

      const nuevasAlertas = [];
      let huboCambios = false;

      const carritoActualizado = prevCarrito.map((item) => {
        const prodId = String(item.id ?? item._id);
        const productoEnCatalogo = catalogo.find(
          (p) => String(p.id ?? p._id) === prodId
        );

        const nombre =
          productoEnCatalogo?.name ||
          productoEnCatalogo?.nombre ||
          item.name ||
          item.nombre ||
          "Producto";

        if (!productoEnCatalogo) {
          // El producto fue eliminado del catálogo
          nuevasAlertas.push(`"${nombre}" ya no está disponible en el catálogo.`);
          if (item.stock !== 0) huboCambios = true;
          return { ...item, stock: 0 };
        }

        const stockActual = Number(productoEnCatalogo.stock ?? 0);
        const precioActual = Number(
          productoEnCatalogo.price ?? productoEnCatalogo.precio ?? item.price ?? 0
        );

        if (stockActual <= 0) {
          nuevasAlertas.push(`"${nombre}" se encuentra actualmente sin stock disponible.`);
          if (item.stock !== 0) huboCambios = true;
          return { ...item, stock: 0, price: precioActual };
        }

        if (item.cantidad > stockActual) {
          nuevasAlertas.push(
            `"${nombre}": solo quedan ${stockActual} unidades disponibles (tu carrito tiene ${item.cantidad}).`
          );
          if (item.stock !== stockActual) huboCambios = true;
          return { ...item, stock: stockActual, price: precioActual };
        }

        if (item.stock !== stockActual || item.price !== precioActual) {
          huboCambios = true;
        }

        return { ...item, stock: stockActual, price: precioActual };
      });

      setAlertasStock(nuevasAlertas);
      return huboCambios ? carritoActualizado : prevCarrito;
    });
  }, []);

  const limpiarAlertasStock = useCallback(() => {
    setAlertasStock([]);
  }, []);

  // ── Verificación de stock bloqueante ───────────────────────────────────────
  // Si algún producto tiene stock 0 o la cantidad en el carrito supera el stock, se bloquea la compra
  const hayProblemasDeStock = useMemo(() => {
    return carrito.some(
      (item) => Number(item.stock ?? 5) <= 0 || item.cantidad > Number(item.stock ?? 5)
    );
  }, [carrito]);

  // ── Agregar producto ──────────────────────────────────────────────────────
  const agregarAlCarrito = useCallback(
    (producto, cantidad = 1) => {
      const id = producto?.id !== undefined ? producto.id : producto?._id;
      if (id === undefined) return false;

      const nombre = producto.name || producto.nombre || "este producto";
      const stock = Number(producto.stock !== undefined ? producto.stock : 5);

      if (stock <= 0) {
        showAlert({
          title: "Sin stock disponible",
          message: `Lo sentimos, "${nombre}" no tiene stock disponible.`,
          variant: "warning",
        });
        return false;
      }

      const existenteActual = carrito.find(
        (item) => String(item.id ?? item._id) === String(id)
      );
      if (existenteActual && existenteActual.cantidad >= stock) {
        showAlert({
          title: "Stock máximo alcanzado",
          message: `No podés agregar más unidades de "${nombre}". Stock máximo: ${stock}.`,
          variant: "warning",
        });
        return false;
      }

      const cantidadNumerica = Math.max(1, Number(cantidad) || 1);

      setCarrito((prev) => {
        const existente = prev.find(
          (item) => String(item.id ?? item._id) === String(id)
        );
        const cantidadActual = existente ? existente.cantidad : 0;

        if (cantidadActual >= stock) {
          return prev;
        }

        const nuevaCantidad = Math.min(cantidadActual + cantidadNumerica, stock);

        if (existente) {
          return prev.map((item) =>
            String(item.id ?? item._id) === String(id)
              ? { ...item, cantidad: nuevaCantidad, stock }
              : item
          );
        }

        return [
          ...prev,
          { ...producto, id, cantidad: Math.min(cantidadNumerica, stock), stock },
        ];
      });

      return true;
    },
    [carrito, showAlert]
  );

  // ── Eliminar producto ─────────────────────────────────────────────────────
  const eliminarDelCarrito = useCallback((id) => {
    setCarrito((prev) =>
      prev.filter((item) => String(item.id ?? item._id) !== String(id))
    );
  }, []);

  // ── Cambiar cantidad evitando valores inválidos ────────────────────────────
  const cambiarCantidad = useCallback((id, nuevaCantidad) => {
    setCarrito((prev) =>
      prev.map((item) => {
        if (String(item.id ?? item._id) !== String(id)) return item;
        const stock = Number(item.stock ?? 5);
        // Evitar cantidades inválidas: mínimo 1, máximo stock disponible
        const maximoPermitido = Math.max(1, stock);
        const cantidad = Math.max(1, Math.min(Number(nuevaCantidad) || 1, maximoPermitido));
        return { ...item, cantidad };
      })
    );
  }, []);

  // ── Aumentar cantidad de un producto ──────────────────────────────────────
  const aumentarCantidad = useCallback((id) => {
    setCarrito((prev) =>
      prev.map((item) => {
        if (String(item.id ?? item._id) !== String(id)) return item;
        const stock = Number(item.stock ?? 5);
        if (item.cantidad >= stock) return item;
        return { ...item, cantidad: item.cantidad + 1 };
      })
    );
  }, []);

  // ── Disminuir cantidad de un producto ─────────────────────────────────────
  const disminuirCantidad = useCallback((id) => {
    setCarrito((prev) =>
      prev.map((item) => {
        if (String(item.id ?? item._id) !== String(id)) return item;
        if (item.cantidad <= 1) return item;
        return { ...item, cantidad: item.cantidad - 1 };
      })
    );
  }, []);

  // ── Vaciar carrito luego de compra confirmada ──────────────────────────────
  const vaciarCarrito = useCallback(() => {
    setCarrito([]);
    setAlertasStock([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (err) {
      console.error("Error al limpiar carrito en localStorage:", err);
    }
  }, []);

  // ── Totales ───────────────────────────────────────────────────────────────
  const cantidadTotal = carrito.reduce((acc, item) => acc + item.cantidad, 0);

  const subtotal = carrito.reduce(
    (acc, item) => acc + Number(item.price ?? item.precio ?? 0) * item.cantidad,
    0
  );

  const total = subtotal;

  const value = {
    carrito,
    mostrarCarrito,
    setMostrarCarrito,
    alertasStock,
    hayProblemasDeStock,
    sincronizarConInventario,
    limpiarAlertasStock,
    agregarAlCarrito,
    eliminarDelCarrito,
    cambiarCantidad,
    aumentarCantidad,
    disminuirCantidad,
    vaciarCarrito,
    cantidadTotal,
    subtotal,
    total,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export default CartProvider;
