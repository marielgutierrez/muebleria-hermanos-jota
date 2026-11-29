// Servicio de pedidos — Conecta con el endpoint /api/orders (o /api/pedidos)
// Requiere token JWT en headers para autenticar al usuario.

const getApiBaseUrl = () => {
  const envUrl =
    (typeof import.meta !== "undefined" && import.meta.env?.VITE_API_URL) || "";

  if (!envUrl || !envUrl.trim()) {
    return "http://localhost:4000/api";
  }

  let clean = envUrl.trim().replace(/\/+$/, "");
  clean = clean.replace(/\/(productos|products|auth|orders|pedidos)$/i, "");

  return clean.endsWith("/api") ? clean : `${clean}/api`;
};

const API_URL = getApiBaseUrl();

/**
 * Función auxiliar para obtener el token del almacenamiento si no se provee.
 */
function resolverToken(tokenExplicito) {
  if (tokenExplicito) return tokenExplicito;
  try {
    return localStorage.getItem("token");
  } catch {
    return null;
  }
}

/**
 * Crea un nuevo pedido enviando los items y token en los headers de autorización.
 * @param {{ items: Array, total?: number }} datosPedido
 * @param {string} [token] - Token JWT del usuario autenticado
 * @returns {Promise<object>} Detalle del pedido creado
 */
export async function crearPedido(datosPedido, token) {
  const authToken = resolverToken(token);

  if (!authToken) {
    throw new Error(
      "Debés iniciar sesión para poder confirmar tu compra. No se encontró token de autenticación."
    );
  }

  // Normalizar items según formato requerido por el backend
  const items = (datosPedido.items || datosPedido.productos || []).map((it) => ({
    product: it.product || it.productId || it.id || it._id,
    productId: it.productId || it.product || it.id || it._id,
    quantity: Number(it.quantity || it.cantidad || 1),
    cantidad: Number(it.cantidad || it.quantity || 1),
    name: it.name || it.nombre || "Producto Hermanos Jota",
    price: Number(it.price || it.precio || 0),
    imageUrl: it.imageUrl || it.image || it.imagen || "/images/products/sillon-copacabana.png",
  }));

  if (items.length === 0) {
    throw new Error("El carrito está vacío. No hay productos para comprar.");
  }

  const response = await fetch(`${API_URL}/orders`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify({
      items,
      total: datosPedido.total,
    }),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errorMsg =
      data.message ||
      data.error ||
      `Error ${response.status} al procesar la compra en el servidor.`;
    throw new Error(errorMsg);
  }

  return data.order || data;
}

/**
 * Obtiene el historial de pedidos del usuario autenticado.
 * @param {string} [token] - Token JWT
 * @returns {Promise<Array>} Lista de pedidos del usuario
 */
export async function obtenerMisPedidos(token) {
  const authToken = resolverToken(token);

  if (!authToken) {
    throw new Error("Iniciá sesión para consultar tus pedidos.");
  }

  const response = await fetch(`${API_URL}/orders/my-orders`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${authToken}`,
      Accept: "application/json",
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errorMsg =
      data.message ||
      data.error ||
      `Error ${response.status} al obtener pedidos del servidor.`;
    throw new Error(errorMsg);
  }

  return Array.isArray(data) ? data : data.orders || [];
}

/**
 * Alias compatible con versiones anteriores
 */
export const obtenerPedidos = obtenerMisPedidos;

/**
 * Obtiene el detalle de un pedido específico por ID.
 * @param {string} id - ID del pedido
 * @param {string} [token] - Token JWT
 * @returns {Promise<object>} Pedido
 */
export async function obtenerPedidoPorId(id, token) {
  const authToken = resolverToken(token);

  if (!authToken) {
    throw new Error("Iniciá sesión para consultar el detalle del pedido.");
  }

  const response = await fetch(`${API_URL}/orders/${id}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${authToken}`,
      Accept: "application/json",
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errorMsg =
      data.message ||
      data.error ||
      `Error ${response.status} al consultar el pedido.`;
    throw new Error(errorMsg);
  }

  return data.order || data;
}
