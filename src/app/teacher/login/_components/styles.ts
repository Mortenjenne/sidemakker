import { look } from "../../../_styles/look";
import { roomStyles } from "../../../_styles/room-styles";

/**
 * The font is put at this address by `scripts/pack.mjs`, because Next.js gives its own fonts only to
 * its pages. With `pnpm dev` the computer's own font is shown instead.
 */
export const styles = /* CSS */ `
${look}${roomStyles}
@font-face {
  font-family: "Geist Sans";
  src: url("/geist.woff2") format("woff2");
  font-display: swap;
  font-weight: 100 900;
}
.login {
  font-family: "Geist Sans", var(--font-ui);
}
.login .room {
  box-shadow: var(--drawing-shadow);
}

.login .class-mates {
  visibility: hidden;
  block-size: var(--space-l);
}

.login .daylight {
  opacity: 0.62;
}

.login .middle {
  width: min(100%, 28rem);
  text-align: center;
}

.login .middle h1 {
  margin-bottom: calc(var(--space-xl) + var(--space-l));
  font-size: clamp(2.125rem, 1.6rem + 2.2vw, 3rem);
}

.desk {
  position: relative;
  display: grid;
  border: 1px solid var(--line-control);
  border-radius: var(--corner-small);
  background: var(--paper);
  text-align: start;
}

/* The teacher's chair lights up as the desk receives focus. */
.desk::before {
  content: "";
  position: absolute;
  bottom: calc(100% + var(--space-s));
  left: 50%;
  inline-size: 4rem;
  block-size: var(--space-m);
  translate: -50% 0;
  border-radius: var(--corner-control) var(--corner-control) var(--space-xs) var(--space-xs);
  background: var(--ink);
}

.desk:focus-within::before {
  background: var(--brand);
}

.line {
  display: flex;
  flex-direction: column-reverse;
  min-inline-size: 0;
  padding: var(--space-s) var(--space-m) var(--space-xs);
}

.line + .line {
  border-block-start: 1px solid var(--line);
}

.line label {
  color: var(--quiet);
  font-size: var(--text-small);
  font-weight: var(--weight-medium);
}

.line input {
  min-block-size: var(--target-size);
  min-inline-size: 0;
  padding-inline: var(--space-xs);
  margin-inline: calc(-1 * var(--space-xs));
  border: 0;
  border-radius: var(--corner-control);
  background: transparent;
  color: inherit;
  font: inherit;
}

.line input:focus-visible {
  outline-width: 2px;
  outline-offset: -2px;
}

.line input[inputmode="numeric"] {
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.08em;
}

.login .submit {
  inline-size: 100%;
  margin-block-start: var(--space-control);
}

.help {
  padding-block-start: var(--space-control);
  color: var(--quiet);
  font-size: var(--text-note);
  text-wrap: balance;
}

.help [role="alert"] {
  color: var(--wrong);
  font-weight: var(--weight-medium);
}

.again {
  min-block-size: var(--target-size);
  margin-block-start: var(--space-s);
  padding-inline: var(--space-m);
  border: 0;
  background: transparent;
  color: var(--quiet);
  font: inherit;
  font-size: var(--text-note);
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
}

.refused {
  animation: shake 380ms var(--ease-out);
}

@keyframes shake {
  20% {
    transform: translateX(-8px);
  }
  45% {
    transform: translateX(6px);
  }
  70% {
    transform: translateX(-3px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .refused {
    animation: none;
  }
}
`;
