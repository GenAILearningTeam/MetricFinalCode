import React, { useEffect, useRef } from "react";
import styles from "./ConfirmDialog.module.css";

export default function ConfirmDialog({
  title,
  description,
  confirmLabel = "Delete",
  cancelLabel = "Cancel",
  centered = false,
  emphasizeDescription = false,
  isBusy = false,
  onCancel,
  onConfirm,
}) {
  const cancelButtonRef = useRef(null);
  const dialogRef = useRef(null);
  const onCancelRef = useRef(onCancel);
  const isBusyRef = useRef(isBusy);

  useEffect(() => {
    onCancelRef.current = onCancel;
    isBusyRef.current = isBusy;
  }, [isBusy, onCancel]);

  useEffect(() => {
    const previouslyFocused = document.activeElement;
    cancelButtonRef.current?.focus();

    function handleKeyDown(event) {
      if (event.key === "Escape" && !isBusyRef.current) {
        onCancelRef.current();
        return;
      }

      if (event.key !== "Tab") return;
      const buttons = dialogRef.current?.querySelectorAll("button:not(:disabled)");
      if (!buttons?.length) return;
      const firstButton = buttons[0];
      const lastButton = buttons[buttons.length - 1];
      if (event.shiftKey && document.activeElement === firstButton) {
        event.preventDefault();
        lastButton.focus();
      } else if (!event.shiftKey && document.activeElement === lastButton) {
        event.preventDefault();
        firstButton.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      if (previouslyFocused instanceof HTMLElement && previouslyFocused.isConnected) {
        previouslyFocused.focus();
      }
    };
  }, []);

  return (
    <div
      className={styles.backdrop}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isBusy) onCancel();
      }}
      role="presentation"
    >
      <section
        aria-describedby="confirmation-description"
        aria-labelledby="confirmation-title"
        aria-modal="true"
        className={`${styles.dialog}${centered ? ` ${styles.centered}` : ""}`}
        ref={dialogRef}
        role="alertdialog"
      >
        {!centered && <span aria-hidden="true" className={styles.icon}>!</span>}
        <h2 id="confirmation-title">{title}</h2>
        <p
          className={emphasizeDescription ? styles.emphasizedDescription : undefined}
          id="confirmation-description"
        >
          {description}
        </p>
        <div className={`${styles.actions}${centered ? ` ${styles.centeredActions}` : ""}`}>
          <button
            className={styles.cancelButton}
            disabled={isBusy}
            onClick={onCancel}
            ref={cancelButtonRef}
            type="button"
          >
            {cancelLabel}
          </button>
          <button
            aria-busy={isBusy}
            className={styles.confirmButton}
            disabled={isBusy}
            onClick={onConfirm}
            type="button"
          >
            {isBusy && <span aria-hidden="true" className="button-spinner" />}
            {isBusy ? "Deleting..." : confirmLabel}
          </button>
        </div>
      </section>
    </div>
  );
}
