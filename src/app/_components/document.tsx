import type { ReactNode } from "react";
import { texts } from "../../texts";

/** A whole page for `plainHtml`, with its styles inside, for the pages that Next.js doesn't make. */
export function Document(props: { title: string; styles: string; children: ReactNode }) {
  return (
    <html lang={texts.language}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="robots" content="noindex, nofollow" />
        <meta name="theme-color" content="#f4f5f6" />
        <title>{`${props.title} · ${texts.name}`}</title>
        <link rel="icon" href="/icon.svg" />
        <style dangerouslySetInnerHTML={{ __html: props.styles }} />
      </head>
      <body>{props.children}</body>
    </html>
  );
}
