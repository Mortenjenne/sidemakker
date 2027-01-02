import { useRef, useState } from "react";
import { arrange, type Arrangement } from "../../../../../seating/arrange";
import { neighbours } from "../../../../../seating/pairs";
import type { NewPlan, PlannerData, Seats } from "../../../../../server/planner";
import { PUBLISH_PLAN, SAVE_PLAN } from "../../../_lib/addresses";
import { askServer } from "../../../_lib/ask-server";
import { BY_HAND, EVERYONE, glide } from "./glide";
import { type Change, changePlan, lockedSeats, openPlan, type Plan } from "./plan";
import type { Problem } from "./tell-problem";
import { useSaving } from "./use-saving";
import type { Tables } from "./use-tables";

/** The plan on the screen, what the teacher can do to it, and how saving it goes. */
export function usePlan(data: PlannerData, page: string, standing: Tables) {
  const { classId, tables } = data;
  const [atFirst] = useState(() => openPlan(data.seats, data.locked, tables.length));
  const [plan, setPlan] = useState(atFirst);
  const { inOrder, wasAccepted, saving, savePlan, isSavedAlready } = useOrder(
    classId,
    page,
    standing,
  );
  const newestPlan = useRef(plan);

  const { publishPlan, isPublishing } = usePlanPublishing(wasAccepted, standing);

  /** Shows the change at once and saves it. `also` happens in the same picture. */
  function change(what: Change, also = () => {}) {
    if (standing.isStale || standing.editing.current) return;
    const next = changePlan(plan, what);
    const show = () => {
      also();
      setPlan(next);
    };
    const moved = next.seats.filter((student, seat) => student !== plan.seats[seat]);
    glide(show, moved.length > 2 ? EVERYONE : BY_HAND);
    if (next === plan) return;
    newestPlan.current = next;
    standing.forgetUndo();
    void savePlan(inOrder(next));
  }

  const randomization = useRandomization(data, plan, standing, change);

  return {
    seats: plan.seats,
    locked: plan.locked,
    lockedSeats: lockedSeats(plan),
    /** Only the last change can be taken back, and that may have been a table. */
    canUndo: plan.before !== null && !standing.isLast,
    change,
    ...randomization,
    saving,
    isPublishing,
    showSaved: (saved: Pick<PlannerData, "seats" | "locked" | "tables">) => {
      const next = openPlan(saved.seats, saved.locked, saved.tables.length);
      newestPlan.current = next;
      setPlan(next);
    },
    /** Saves the plan as well, but that says nothing about one that is newer, or has other locks. */
    publishPlan: async () => {
      const answer = await publishPlan(inOrder(plan));
      if (wasPublished(answer) && newestPlan.current === plan) isSavedAlready();
      return answer;
    },
    saveAgain: () => {
      if (!standing.isStale && !standing.editing.current) void savePlan(inOrder(plan));
    },
  };
}

function useRandomization(
  data: PlannerData,
  plan: Plan,
  standing: Tables,
  change: (what: Change) => void,
) {
  const [presses, setPresses] = useState(0);
  function seatEveryone(): Problem | null {
    if (standing.isStale || standing.editing.current) return null;
    const result = randomize(plan, { ...data, tables: standing.spots });
    if (!result.ok) return result;
    setPresses(presses + 1);
    change({ type: "seat everyone", seats: result.seats });
    return null;
  }
  return { presses, seatEveryone };
}

/** Gives everyone who isn't locked a seat by chance. */
function randomize(plan: Plan, { students, rules, tables }: PlannerData): Arrangement | Problem {
  const result = arrange({
    students: students.map(({ id }) => id),
    tables: tables.length,
    rules,
    previous: neighbours(plan.seats),
    locked: lockedSeats(plan),
  });
  const isEveryoneLocked = students.length > 0 && plan.locked.length === students.length;
  return result.ok && isEveryoneLocked ? { ok: false, reason: "locked" } : result;
}

/** Saves the plans of this page in order, and remembers what the server has said yes to. */
function useOrder(classId: number, page: string, standing: Tables) {
  const saves = useRef(0);
  const [accepted] = useState(() => new WeakSet<Seats>());

  /** The plan as it is sent, with its place in the order. */
  const inOrder = ({ seats, locked, randomized }: Plan): NewPlan => ({
    classId,
    tableVersion: standing.tableVersion,
    seats,
    locked: [...locked],
    randomized: randomized && !accepted.has(randomized) ? randomized : null,
    turn: { page, number: ++saves.current },
  });
  const wasAccepted = ({ randomized }: NewPlan) => void (randomized && accepted.add(randomized));

  const savingPlans = useSaving(async (sent: NewPlan) => {
    const reply = await askServer<true | "room changed">(SAVE_PLAN, sent);
    if (reply === "room changed") {
      standing.markStale();
      return true;
    }
    const isSaved = reply === true;
    if (isSaved) wasAccepted(sent);
    return isSaved;
  });
  return { inOrder, wasAccepted, ...savingPlans };
}

/** The answer is the class's code when it went well. */
const wasPublished = (answer: string | null) => answer !== null && answer !== "no answer";

function usePlanPublishing(wasAccepted: (sent: NewPlan) => void, standing: Tables) {
  const [publishing, setPublishing] = useState(false);

  async function publishPlan(sent: NewPlan) {
    if (standing.isStale || standing.editing.current) return null;
    setPublishing(true);
    try {
      // The students get the tables as they are on the server, so the teacher must have seen them.
      if (!(await standing.saveWaiting())) return null;
      const answer = await askServer<string>(PUBLISH_PLAN, sent);
      if (answer === "room changed") {
        standing.markStale();
        return null;
      }
      if (wasPublished(answer)) wasAccepted(sent);
      return answer;
    } finally {
      setPublishing(false);
    }
  }

  return { publishPlan, isPublishing: publishing };
}
