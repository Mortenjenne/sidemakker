import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { texts } from "../texts";
import { look } from "./_styles/look";
import { roomStyles } from "./_styles/room-styles";

export const metadata: Metadata = {
  title: texts.name,
  robots: { index: false, follow: false },
  // Codes such as 23456789 must not become phone links.
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { themeColor: "#f4f5f6", viewportFit: "cover" };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang={texts.language}>
      <body>
        <style>{look + roomStyles}</style>
        {children}
      </body>
    </html>
  );
}
