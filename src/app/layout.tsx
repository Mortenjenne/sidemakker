import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { texts } from "../texts";
import "./app.css";
import { look } from "./look";

export const metadata: Metadata = {
  title: texts.name,
  robots: { index: false, follow: false },
  // Codes such as 23456789 must not become phone links.
  formatDetection: { telephone: false },
};

export const viewport: Viewport = { themeColor: "#f3efe7", viewportFit: "cover" };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang={texts.language}>
      <body>
        <style>{look}</style>
        {children}
      </body>
    </html>
  );
}
