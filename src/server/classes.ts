import type { ISql } from "postgres";

export type ClassSummary = { id: number; name: string };

export function loadClasses(sql: ISql) {
  return sql<ClassSummary[]>`select id, name from classes order by id`;
}
