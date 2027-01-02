/** Asks for the whole screen. If the browser says no, the show plays in the window. */
export function fillScreen(): void {
  if (document.fullscreenElement) return;
  // An iPhone has no such thing for a page.
  void document.documentElement.requestFullscreen?.({ navigationUI: "hide" }).catch(() => {});
}

export function leaveFullScreen(): void {
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
}
