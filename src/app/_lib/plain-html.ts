import type { ReactElement } from "react";

/** The page as finished HTML and nothing else. React makes the text in it harmless. */
export async function plainHtml(page: ReactElement, status = 200) {
  const draw = await drawer();
  return htmlAnswer(draw(page), status);
}

/** Gives what turns a page into text. */
export async function drawer() {
  // Next.js only allows this import while the app runs, not at the top of the file.
  const { renderToStaticMarkup } = await import("react-dom/server");
  return (page: ReactElement) => `<!doctype html>${renderToStaticMarkup(page)}`;
}

export const htmlAnswer = (html: string, status = 200) =>
  new Response(html, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
