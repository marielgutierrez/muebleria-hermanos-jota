import { useContext } from "react";
import ModalContext from "./ModalContext";

/**
 * Hook para mostrar modales de alerta o confirmación acordes al diseño del sitio.
 */
export function useModal() {
  const ctx = useContext(ModalContext);
  if (!ctx) {
    throw new Error("useModal debe usarse dentro de un <ModalProvider>");
  }
  return ctx;
}

export default useModal;
