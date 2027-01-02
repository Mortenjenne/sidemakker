import type { ComponentProps } from "react";
import { Toaster } from "sonner";
import { teacherTexts } from "../../../texts/teacher";
import styles from "./notifications.module.css";

type Props = Pick<
  ComponentProps<typeof Toaster>,
  "expand" | "offset" | "mobileOffset" | "visibleToasts"
>;

/** Where short messages are shown, in the corner of the screen. */
export function Notifications(props: Props) {
  return (
    <Toaster
      className={styles.toasts}
      containerAriaLabel={teacherTexts.notifications}
      position="bottom-right"
      richColors
      {...props}
    />
  );
}
