import { useEffect, useId, useRef } from "react";

/**
 * Modal nativo (<dialog>) acorde al estilo visual de Hermanos Jota.
 * Soporta alertas informativas y diálogos de confirmación.
 */
function AppModal({ modalState, onResolve }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const isOpen = Boolean(modalState);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  // Fallback para navegadores sin soporte de <dialog closedby="any">
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;

    const handleBackdropClick = (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const isDialogContent =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;

      if (!isDialogContent) {
        dialog.close("");
      }
    };

    dialog.addEventListener("click", handleBackdropClick);
    return () => {
      dialog.removeEventListener("click", handleBackdropClick);
    };
  }, []);

  const handleClose = () => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const result = dialog.returnValue;
    dialog.returnValue = "";
    onResolve(result === "confirm");
  };

  const {
    type = "alert",
    variant = "info",
    title = "Aviso",
    message = "",
    confirmText = "Confirmar",
    cancelText = "Cancelar",
    okText = "Entendido",
  } = modalState || {};

  const isConfirm = type === "confirm";

  return (
    <dialog
      ref={dialogRef}
      className={`app-modal app-modal--${variant}`}
      closedby="any"
      aria-labelledby={titleId}
      onClose={handleClose}
    >
      {modalState && (
        <div className="app-modal__content">
          <div className="app-modal__header">
            <h1 id={titleId} className="app-modal__title">
              {title}
            </h1>
            <button
              type="button"
              className="app-modal__close-btn"
              onClick={() => dialogRef.current?.close("")}
              aria-label="Cerrar aviso"
            >
              ✕
            </button>
          </div>

          <div className="app-modal__body">
            {message.split("\n").map((line, index) => (
              <p key={index} className="app-modal__message">
                {line}
              </p>
            ))}
          </div>

          <form method="dialog" className="app-modal__actions">
            {isConfirm ? (
              <>
                <button
                  type="submit"
                  value="cancel"
                  className="btn btn--secondary btn--small"
                  autoFocus
                >
                  {cancelText}
                </button>
                <button
                  type="submit"
                  value="confirm"
                  className={`btn btn--small ${
                    variant === "danger" ? "btn--danger" : "btn--primary"
                  }`}
                >
                  {confirmText}
                </button>
              </>
            ) : (
              <button
                type="submit"
                value="ok"
                className="btn btn--primary btn--small"
                autoFocus
              >
                {okText}
              </button>
            )}
          </form>
        </div>
      )}
    </dialog>
  );
}

export default AppModal;
