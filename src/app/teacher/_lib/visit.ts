import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import type { ClassSummary } from "../../../server/classes";
import type { TeacherId } from "../../../server/login";
import { loginFrom } from "../../../server/teacher";
import { isClassNumber, SIDEBAR } from "./addresses";

/** Who is visiting, and how they like the page. The door has asked already, and this asks again. */
export async function visit(): Promise<{ teacherId: TeacherId; who: string; folded: boolean }> {
  const login = await loginFrom(await headers());
  if (login === null) notFound();
  const { teacherId, email } = login;
  // The class can see this on the big screen, and the whole email is half of what it takes to log in.
  const who = email.slice(0, email.lastIndexOf("@"));
  return { teacherId, who, folded: (await cookies()).get(SIDEBAR)?.value === "folded" };
}

/** The number in the address of a class. */
export async function classIdIn(params: Promise<{ classId: string }>): Promise<number> {
  const { classId } = await params;
  if (!isClassNumber(classId)) notFound();
  return Number(classId);
}

/** The class that is open, among all the teacher's own. */
export function activeClass(classes: ClassSummary[], classId: number): ClassSummary {
  return classes.find(({ id }) => id === classId) ?? notFound();
}
