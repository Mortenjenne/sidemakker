import type { StudentId } from "../../../../../seating/pairs";
import type { Rule } from "../../../../../server/rules";
import { teacherTexts } from "../../../../../texts/teacher";
import { DeskIcon } from "../../../_components/desk-icon";
import list from "./class-list.module.css";
import { namesIn } from "../_lib/why-not";

const texts = teacherTexts.rules;

export type RuleListProps = {
  /** What a screen reader calls the list. */
  label: string;
  rules: readonly Rule[];
  nameOf: (student: StudentId) => string;
  onRemove: (rule: Rule, button: Element) => void;
};

/** Rules as sentences, each with a button that removes it. */
export function RuleList({ label, rules, nameOf, onRemove }: RuleListProps) {
  return (
    <ul role="list" aria-label={label} className={list.list}>
      {rules.map((rule) => {
        const names = namesIn(rule.pair, nameOf);
        return (
          <li key={rule.pair.toSorted().join()}>
            <span>{texts.sentence[rule.kind](...names)}</span>
            <button
              type="button"
              className={list.icon}
              aria-label={texts.remove(...names)}
              title={texts.remove(...names)}
              onClick={({ currentTarget, detail }) => {
                // The second half of a double click can land on the rule that has moved up.
                if (detail < 2) onRemove(rule, currentTarget);
              }}
            >
              <DeskIcon name="remove" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
