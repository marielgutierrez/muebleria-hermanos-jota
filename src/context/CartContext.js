import { createContext } from "react";

// Contexto del carrito — aislado para Fast Refresh de React y ESLint
const CartContext = createContext(null);

export default CartContext;
