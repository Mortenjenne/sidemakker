import type { ReactNode } from "react";
import type { PublishedPlan } from "../../../../server/published-plan";
import { texts } from "../../../../texts";
import { Room } from "../../../_components/room";
import { SeatDrawing } from "../../../_components/seat-drawing";
import { listNames } from "../_lib/list-names";
import { styles } from "./styles";

export function StudentPage({ plan }: { plan: PublishedPlan }) {
  return (
    <Document title={texts.plan.title}>
      <div className="plan">
        <header>
          <p className="brand">{texts.name}</p>
          <h1>{texts.plan.title}</h1>
        </header>
        <main>
          {/* The list says the same in a better order for a screen reader. */}
          <div aria-hidden="true">
            <SeatDrawing room={plan.room} tables={plan.tables} />
          </div>
          <section>
            <h2>{texts.plan.everyone}</h2>
            {/* Safari forgets that it is a list when the dots are gone. */}
            <ul role="list">
              {listNames(plan).map(({ name, table, nextTo }) => (
                <li key={name}>
                  <b>{name}</b> <span className="where">{texts.plan.table(table)}</span>{" "}
                  <span className="mate">
                    {nextTo ? texts.plan.nextTo(nextTo) : texts.plan.alone}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </main>
      </div>
    </Document>
  );
}

/** The same room as the start page, when there is no plan to show. */
export function MessagePage({ about }: { about: "none" | "busy" | "failed" }) {
  const { title, text } = texts.plan[about];
  return (
    <Document title={title}>
      <Room title={title}>
        <p>{text}</p>
        {about === "none" ? (
          <a className="press" href="/">
            {texts.notFound.back}
          </a>
        ) : (
          <a className="press" href="">
            {texts.failed.back}
          </a>
        )}
      </Room>
    </Document>
  );
}

function Document({ title, children }: { title: string; children: ReactNode }) {
  return (
    <html lang={texts.language}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="robots" content="noindex, nofollow" />
        <meta name="theme-color" content="#f4f5f6" />
        <title>{`${title} · ${texts.name}`}</title>
        <link rel="icon" href="/icon.svg" />
        <style dangerouslySetInnerHTML={{ __html: styles }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
