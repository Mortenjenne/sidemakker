import { GeistSans } from "geist/font/sans";
import type { ReactNode } from "react";
import styles from "./layout.module.css";

export default function TeacherLayout({ children }: { children: ReactNode }) {
  return <div className={`${GeistSans.variable} ${styles.teacher}`}>{children}</div>;
}
