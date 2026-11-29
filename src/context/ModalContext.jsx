import { useCallback, useMemo, useRef, useState } from "react";
import ModalContext from "./ModalContext";
import AppModal from "../components/AppModal";

/**
 * Proveedor global de modales (<dialog>) para reemplazar alert() y confirm().
 */
export function ModalProvider({ children }) {
  const [modalState, setModalState] = useState(null);
  const resolverRef = useRef(null);

  const openModal = useCallback((config) => {
    return new Promise((resolve) => {
      if (resolverRef.current) {
        resolverRef.current(false);
      }
      resolverRef.current = resolve;
      setModalState(config);
    });
  }, []);

  const handleResolve = useCallback((confirmed) => {
    const resolve = resolverRef.current;
    resolverRef.current = null;
    setModalState(null);
    if (resolve) {
      resolve(confirmed);
    }
  }, []);

  const showAlert = useCallback(
    (messageOrOptions, title = "Aviso") => {
      const options =
        typeof messageOrOptions === "string"
          ? { message: messageOrOptions, title }
          : messageOrOptions;

      return openModal({
        type: "alert",
        variant: "info",
        title: "Aviso",
        okText: "Entendido",
        ...options,
      });
    },
    [openModal]
  );

  const showConfirm = useCallback(
    (messageOrOptions, title = "Confirmar acción") => {
      const options =
        typeof messageOrOptions === "string"
          ? { message: messageOrOptions, title }
          : messageOrOptions;

      return openModal({
        type: "confirm",
        variant: "warning",
        title: "Confirmar acción",
        confirmText: "Confirmar",
        cancelText: "Cancelar",
        ...options,
      });
    },
    [openModal]
  );

  const value = useMemo(
    () => ({ showAlert, showConfirm }),
    [showAlert, showConfirm]
  );

  return (
    <ModalContext.Provider value={value}>
      {children}
      <AppModal modalState={modalState} onResolve={handleResolve} />
    </ModalContext.Provider>
  );
}

export default ModalProvider;
