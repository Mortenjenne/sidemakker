import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import type { ClassSummary } from "../../../server/classes";
import type { TeacherId } from "../../../server/login";
import { teacherFrom } from "../../../server/teacher";
import { isClassNumber, SIDEBAR } from "./addresses";

/** Who is visiting, and how they like the page. The door has asked already, and this asks again. */
export async function visit(): Promise<{ teacherId: TeacherId; folded: boolean }> {
  const teacherId = await teacherFrom(await headers());
  if (teacherId === null) notFound();
  return { teacherId, folded: (await cookies()).get(SIDEBAR)?.value === "folded" };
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
