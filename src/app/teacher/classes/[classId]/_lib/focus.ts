/**
 * True if the keyboard is still where it was when the work began, or nowhere because that place is
 * gone. Otherwise the teacher has moved on, and may be writing somewhere else.
 */
export const isStillIn = (place: Element | null | undefined) =>
  document.activeElement === document.body || Boolean(place?.contains(document.activeElement));
