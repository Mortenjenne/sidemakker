import { useContext, useEffect, useRef, useState } from "react";
import { arrange } from "../../../../../seating/arrange";
import { neighbours } from "../../../../../seating/pairs";
import type { NewPlan, PlannerData, Seats } from "../../../../../server/planner";
import { PUBLISH_PLAN, SAVE_PLAN } from "../../../_lib/addresses";
import { askServer } from "../../../_lib/ask-server";
import { BlockClassNavigation } from "../../../_lib/class-navigation";
import { BY_HAND, EVERYONE, glide } from "./glide";
import { type Change, changePlan, openPlan, type Plan } from "./plan";
import type { Problem } from "./tell-problem";
import { useSaving, type Saving } from "./use-saving";

/** The plan on the screen, what the teacher can do to it, and how saving it goes. */
export function usePlan(data: PlannerData, page: string) {
  const { classId, students, rules, tables } = data;
  const [atFirst] = useState(() => openPlan(data.seats, tables.length));
  const [plan, setPlan] = useState(atFirst);
  const [presses, setPresses] = useState(0);
  const { inOrder, wasAccepted, saving, savePlan, isSavedAlready } = useOrder(classId, page);
  const newestSeats = useRef(plan.seats);

  const publishPlan = usePlanPublishing(saving, wasAccepted);

  /** Shows the change at once and saves it. `also` happens in the same picture. */
  function change(what: Change, also = () => {}) {
    const next = changePlan(plan, what);
    const show = () => {
      also();
      setPlan(next);
    };
    const moved = next.seats.filter((student, seat) => student !== plan.seats[seat]);
    glide(show, moved.length > 2 ? EVERYONE : BY_HAND);
    if (next === plan) return;
    newestSeats.current = next.seats;
    void savePlan(inOrder(next));
  }

  /** Gives the reason when it can't be done. Then nobody is moved. */
  function seatEveryone(): Problem | null {
    const result = arrange({
      students: students.map(({ id }) => id),
      tables: tables.length,
      rules,
      previous: neighbours(plan.seats),
    });
    if (!result.ok) return result;
    setPresses(presses + 1);
    change({ type: "seat everyone", seats: result.seats });
    return null;
  }

  return {
    seats: plan.seats,
    canUndo: plan.before !== null,
    change,
    presses,
    saving,
    hasChanged: plan.seats !== atFirst.seats,
    seatEveryone,
    publishPlan: () => publishPlan(inOrder(plan)),
    saveAgain: () => void savePlan(inOrder(plan)),
    /** Publishing saves the plan as well, but says nothing about a newer one. */
    wasPublished: (seats: Seats) => {
      if (seats === newestSeats.current) isSavedAlready();
    },
  };
}

/** Saves the plans of this page in order, and remembers what the server has said yes to. */
function useOrder(classId: number, page: string) {
  const saves = useRef(0);
  const [accepted] = useState(() => new WeakSet<Seats>());

  /** The plan as it is sent, with its place in the order. */
  const inOrder = ({ seats, randomized }: Plan): NewPlan => ({
    classId,
    seats,
    randomized: randomized && !accepted.has(randomized) ? randomized : null,
    turn: { page, number: ++saves.current },
  });
  const wasAccepted = ({ randomized }: NewPlan) => void (randomized && accepted.add(randomized));

  const savingPlans = useSaving(async (sent: NewPlan) => {
    const isSaved = (await askServer<true>(SAVE_PLAN, sent)) === true;
    if (isSaved) wasAccepted(sent);
    return isSaved;
  });
  return { inOrder, wasAccepted, ...savingPlans };
}

function usePlanPublishing(saving: Saving, wasAccepted: (sent: NewPlan) => void) {
  const [publishing, setPublishing] = useState(false);
  const blockNavigation = useContext(BlockClassNavigation);
  useEffect(
    () => blockNavigation(saving !== "saved" || publishing),
    [blockNavigation, saving, publishing],
  );

  async function publishPlan(sent: NewPlan) {
    setPublishing(true);
    try {
      const answer = await askServer<string>(PUBLISH_PLAN, sent);
      if (answer !== null && answer !== "no answer") wasAccepted(sent);
      return answer;
    } finally {
      setPublishing(false);
    }
  }

  return publishPlan;
}
