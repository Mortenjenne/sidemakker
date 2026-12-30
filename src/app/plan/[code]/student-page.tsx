import type { ReactNode } from "react";
import type { PublishedPlan } from "../../../server/published-plan";
import { texts } from "../../../texts";
import { SeatDrawing } from "../../seat-drawing";
import { listNames } from "./list-names";
import { styles } from "./styles";

export function StudentPage({ plan }: { plan: PublishedPlan }) {
  return (
    <Document title={texts.plan.title}>
      <SeatDrawing room={plan.room} tables={plan.tables} />
      <section>
        <h2>{texts.plan.everyone}</h2>
        <ul>
          {listNames(plan).map(({ name, table, nextTo }) => (
            <li key={name}>
              <b>{name}</b> <span className="where">{texts.plan.table(table)}</span>{" "}
              <span>{nextTo ? texts.plan.nextTo(nextTo) : texts.plan.alone}</span>
            </li>
          ))}
        </ul>
      </section>
    </Document>
  );
}

export function NoPlanPage() {
  return (
    <Document title={texts.plan.none}>
      <p>
        {texts.plan.noneText} <a href="/">{texts.notFound.back}</a>
      </p>
    </Document>
  );
}

function Document({ title, children }: { title: string; children: ReactNode }) {
  return (
    <html lang={texts.language}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="noindex, nofollow" />
        <meta name="theme-color" content="#f3efe6" />
        <title>{`${title} · ${texts.name}`}</title>
        <link rel="icon" href="/icon.svg" />
        <style dangerouslySetInnerHTML={{ __html: styles }} />
      </head>
      <body>
        <header>
          <p>{texts.name}</p>
          <h1>{title}</h1>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
