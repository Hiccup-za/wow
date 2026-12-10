import { useEffect, useRef, type ReactNode } from "react";

interface Props {
  title: string;
  children?: ReactNode;
  submitLabel: string;
  submitDisabled?: boolean;
  /** Red submit button, for things that can't be undone. */
  danger?: boolean;
  onSubmit: () => void;
  onCancel: () => void;
}

/** The app's own modal. Esc, Cancel or a click on the backdrop all cancel. */
export function Modal({ title, children, submitLabel, submitDisabled, danger, onSubmit, onCancel }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dlg = ref.current;
    if (dlg && !dlg.open) dlg.showModal();
    return () => dlg?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby="modal-title"
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      onClick={(e) => {
        // a click on the backdrop lands on the dialog itself
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <form
        className="modal-body"
        onSubmit={(e) => {
          e.preventDefault();
          if (!submitDisabled) onSubmit();
        }}
      >
        <h2 id="modal-title" className="modal-title">
          {title}
        </h2>
        {children}
        <div className="modal-actions">
          <button type="button" className="stone-btn small" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" className={`stone-btn small ${danger ? "danger" : ""}`} disabled={submitDisabled}>
            {submitLabel}
          </button>
        </div>
      </form>
    </dialog>
  );
}
