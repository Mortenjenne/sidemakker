import { useReducer, useRef, useState } from "react";
import { arrange } from "../../seating/arrange";
import { neighbours } from "../../seating/pairs";
import type { NewPlan, PlannerData, Seats } from "../../server/planner";
import { askServer } from "./ask-server";
import { glide } from "./glide";
import { changePlan, openPlan } from "./plan";
import { useSaving } from "./use-saving";

const save = async (plan: NewPlan) => (await askServer<true>("/laerer/gem", plan)) === true;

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

  function seatEveryone() {
    setPresses(presses + 1);
    const result = arrange({
      students: students.map(({ id }) => id),
      tables: tables.length,
      rules,
      previous: neighbours(plan.seats),
    });
    if (!result.ok) return change({ type: "seat everyone", result });
    newestSeats.current = result.seats;
    glide(() => change({ type: "seat everyone", result }));
    void savePlan(inOrder(result.seats));
  }

  return {
    ...plan,
    presses,
    saving,
    hasChanged: plan.seats !== atFirst.seats,
    seatEveryone,
    inOrder,
    saveAgain: () => void savePlan(inOrder(plan.seats)),
    /** Publishing saves the plan as well, but says nothing about a newer one. */
    wasPublished: (seats: Seats) => {
      if (seats === newestSeats.current) isSavedAlready();
    },
  };
}
