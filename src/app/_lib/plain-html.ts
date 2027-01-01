import type { ReactElement } from "react";

/** The page as finished HTML and nothing else. React makes the text in it harmless. */
export async function plainHtml(page: ReactElement, status = 200) {
  // Next.js only allows this import while the app runs, not at the top of the file.
  const { renderToStaticMarkup } = await import("react-dom/server");
  return new Response(`<!doctype html>${renderToStaticMarkup(page)}`, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
