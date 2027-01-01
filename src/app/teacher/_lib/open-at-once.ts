/** As a real dialog, so the browser keeps the keyboard in it and gives it back afterwards. */
export function openAtOnce(dialog: HTMLDialogElement | null) {
  if (dialog && !dialog.open) dialog.showModal();
}
