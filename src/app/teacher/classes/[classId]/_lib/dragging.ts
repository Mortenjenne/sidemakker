import type { StudentId } from "../../../../../seating/pairs";

/** A shorter touch is a tap or the start of a scroll. */
const HOLD = 250;
/** How far a pointer may slip, in pixels, and still be a tap. */
const SLIP = { mouse: 4, touch: 10 };
/** How close to the edge a name must be before the page follows along, and how fast it does. */
const EDGE = 56;
const FASTEST = 12;
/** A name may be dropped this far from a seat. */
const NEAR = 28;

export type DragWork = {
  onLift: (student: StudentId) => void;
  onFollow: (x: number, y: number, isTouch: boolean) => void;
  /** The seat that the student gets if they are dropped now. */
  onOver: (seat: number | null) => void;
  onDrop: (student: StudentId, seat: number | null) => void;
  /** Held and let go again on the same spot. */
  onTap: (student: StudentId) => void;
};

/** Lets every name in an area be dragged to a seat. A mouse drags at once, a finger has to rest first. */
export function watchDrags(area: HTMLElement, work: DragWork) {
  let press: Press | null = null;
  const watching = new AbortController();
  const { signal } = watching;

  area.addEventListener(
    "pointerdown",
    (event) => {
      press?.stop();
      press = null;
      const name = (event.target as Element).closest<HTMLElement>("[data-student]");
      if (event.button !== 0 || !event.isPrimary || !name) return;
      press = new Press(event, name.dataset["student"]!, work);
    },
    { signal },
  );
  // This has to be here before the finger is, or Safari scrolls all the same.
  const keepStill = (event: TouchEvent) => {
    if (press?.isLifted && event.cancelable) event.preventDefault();
  };
  area.addEventListener("touchmove", keepStill, { signal, passive: false });
  // A finger that rests opens a menu on some phones.
  area.addEventListener(
    "contextmenu",
    (event) => {
      if (press?.isHeldByFinger) event.preventDefault();
    },
    { signal },
  );
  // The click that a mouse gives after dropping a name is not a tap. A key has no presses to count.
  area.addEventListener(
    "click",
    (event) => {
      if (press?.wasLifted && event.detail > 0) event.stopPropagation();
    },
    { signal, capture: true },
  );

  return {
    stop: () => press?.stop(),
    end: () => {
      press?.stop();
      watching.abort();
    },
  };
}

/** One press on a name, from the finger comes down until it is lifted or something gets in the way. */
class Press {
  isLifted = false;
  wasLifted = false;
  readonly #isTouch: boolean;
  readonly #pointer: number;
  readonly #from: { x: number; y: number };
  #at: { x: number; y: number };
  #hasMoved = false;
  #over: number | null = null;
  readonly #hold: ReturnType<typeof setTimeout> | undefined;
  readonly #listening = new AbortController();

  constructor(
    event: PointerEvent,
    readonly student: StudentId,
    readonly work: DragWork,
  ) {
    this.#isTouch = event.pointerType !== "mouse";
    this.#pointer = event.pointerId;
    this.#from = this.#at = { x: event.clientX, y: event.clientY };
    if (this.#isTouch) this.#hold = setTimeout(() => this.#lift(), HOLD);

    const { signal } = this.#listening;
    const stop = () => this.stop();
    window.addEventListener("pointermove", (move) => this.#move(move), { signal });
    window.addEventListener("pointerup", (up) => this.#release(up), { signal });
    window.addEventListener("pointercancel", stop, { signal });
    window.addEventListener("blur", stop, { signal });
    // A second finger.
    window.addEventListener("pointerdown", stop, { signal, capture: true });
    window.addEventListener("keydown", ({ key }) => key === "Escape" && stop(), { signal });
  }

  get isHeldByFinger() {
    return this.#isTouch && !this.#listening.signal.aborted;
  }

  /** The name goes back to where it was. */
  stop() {
    const wasLifted = this.isLifted;
    this.#end();
    if (wasLifted) this.work.onDrop(this.student, null);
  }

  #end() {
    this.isLifted = false;
    clearTimeout(this.#hold);
    this.#listening.abort();
  }

  #lift() {
    this.isLifted = this.wasLifted = true;
    this.work.onLift(this.student);
    this.#follow();
    requestAnimationFrame(() => this.#scrollAlong());
  }

  #move({ pointerId, clientX: x, clientY: y }: PointerEvent) {
    if (pointerId !== this.#pointer) return;
    this.#at = { x, y };
    const slip = this.#isTouch ? SLIP.touch : SLIP.mouse;
    this.#hasMoved ||= Math.hypot(x - this.#from.x, y - this.#from.y) > slip;
    if (this.isLifted) return this.#follow();
    if (!this.#hasMoved) return;
    if (this.#isTouch) this.stop();
    else this.#lift();
  }

  #release({ pointerId }: PointerEvent) {
    if (pointerId !== this.#pointer) return;
    const { isLifted } = this;
    this.#end();
    if (!isLifted) return;
    if (this.#hasMoved) this.work.onDrop(this.student, this.#over);
    else this.work.onTap(this.student);
  }

  #follow() {
    this.work.onFollow(this.#at.x, this.#at.y, this.#isTouch);
    const over = this.#hasMoved ? seatAt(this.#at.x, this.#at.y) : null;
    if (over !== this.#over) this.work.onOver(over);
    this.#over = over;
  }

  /** The page, or a room that is wider than the screen, moves along when the name is at the edge. */
  #scrollAlong() {
    if (!this.isLifted) return;
    if (this.#hasMoved) {
      const { x, y } = this.#at;
      window.scrollBy({ top: push(y, 0, window.innerHeight), behavior: "instant" });
      const sideways = document.elementFromPoint(x, y)?.closest(".sideways");
      sideways?.scrollBy({ left: push(x, 0, window.innerWidth), behavior: "instant" });
      this.#follow();
    }
    requestAnimationFrame(() => this.#scrollAlong());
  }
}

function push(at: number, from: number, to: number): number {
  const tooFar = Math.min(at - from - EDGE, 0) + Math.max(at - to + EDGE, 0);
  return Math.max(-1, Math.min(1, tooFar / EDGE)) * FASTEST;
}

/** The seat under a point, or the nearest one if it is close. Null outside the room. */
function seatAt(x: number, y: number): number | null {
  const here = document.elementFromPoint(x, y);
  const room = here?.closest(".walls");
  if (!room) return null;
  const hit = here?.closest<HTMLElement>("[data-seat]");
  if (hit) return Number(hit.dataset["seat"]);
  let nearest: number | null = null;
  let shortest = NEAR;
  for (const seat of room.querySelectorAll<HTMLElement>("[data-seat]")) {
    const { left, right, top, bottom } = seat.getBoundingClientRect();
    const distance = Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom));
    if (distance < shortest) [nearest, shortest] = [Number(seat.dataset["seat"]), distance];
  }
  return nearest;
}
