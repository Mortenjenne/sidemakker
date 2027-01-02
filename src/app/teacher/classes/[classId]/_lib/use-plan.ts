import { useContext, useEffect, useReducer, useRef, useState } from "react";
import { arrange } from "../../../../../seating/arrange";
import { neighbours } from "../../../../../seating/pairs";
import type { NewPlan, PlannerData, Seats } from "../../../../../server/planner";
import { PUBLISH_PLAN, SAVE_PLAN } from "../../../_lib/addresses";
import { askServer } from "../../../_lib/ask-server";
import { BlockClassNavigation } from "../../../_lib/class-navigation";
import { glide } from "./glide";
import { changePlan, openPlan } from "./plan";
import type { Problem } from "./tell-problem";
import { useSaving, type Saving } from "./use-saving";

const save = async (plan: NewPlan) => (await askServer<true>(SAVE_PLAN, plan)) === true;

/** The plan on the screen, what the teacher can do to it, and how saving it goes. */
export function usePlan(data: PlannerData, page: string) {
  const { classId, students, rules, tables } = data;
  const [atFirst] = useState(() => openPlan(data.seats, tables.length));
  const [plan, change] = useReducer(changePlan, atFirst);
  const [presses, setPresses] = useState(0);
  const { saving, savePlan, isSavedAlready } = useSaving(save);
  const newestSeats = useRef(plan.seats);
  const saves = useRef(0);

  /** The plan as it is sent, with its place in the order. */
  const inOrder = (seats: Seats): NewPlan => ({
    classId,
    seats,
    turn: { page, number: ++saves.current },
  });

  const publishPlan = usePlanPublishing(saving, inOrder);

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
    const { seats } = result;
    newestSeats.current = seats;
    glide(() => change({ type: "seat everyone", seats }));
    void savePlan(inOrder(seats));
    return null;
  }

  return {
    ...plan,
    presses,
    saving,
    hasChanged: plan.seats !== atFirst.seats,
    seatEveryone,
    publishPlan,
    saveAgain: () => void savePlan(inOrder(plan.seats)),
    /** Publishing saves the plan as well, but says nothing about a newer one. */
    wasPublished: (seats: Seats) => {
      if (seats === newestSeats.current) isSavedAlready();
    },
  };
}

function usePlanPublishing(saving: Saving, inOrder: (seats: Seats) => NewPlan) {
  const [publishing, setPublishing] = useState(false);
  const blockNavigation = useContext(BlockClassNavigation);
  useEffect(
    () => blockNavigation(saving !== "saved" || publishing),
    [blockNavigation, saving, publishing],
  );

  async function publishPlan(seats: Seats) {
    setPublishing(true);
    try {
      return await askServer<string>(PUBLISH_PLAN, inOrder(seats));
    } finally {
      setPublishing(false);
    }
  }

  return publishPlan;
}
