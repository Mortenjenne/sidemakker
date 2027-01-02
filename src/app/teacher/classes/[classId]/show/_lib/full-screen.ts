/** The last time it was asked for. The browser can take a moment to answer. */
let asked: Promise<void> | undefined;

/** Asks for the whole screen. If the browser says no, the show plays in the window. */
export function fillScreen(): void {
  if (document.fullscreenElement) return;
  // An iPhone has no such thing for a page.
  asked = document.documentElement.requestFullscreen?.({ navigationUI: "hide" }).catch(() => {});
}

/** Also when the browser hasn't got as far as filling it yet. */
export async function leaveFullScreen(): Promise<void> {
  await asked;
  if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
}
