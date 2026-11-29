import { createContext } from "react";

// Contexto de modales — aislado para Fast Refresh de React y ESLint
const ModalContext = createContext(null);

export default ModalContext;
