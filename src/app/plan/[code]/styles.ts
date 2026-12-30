import { look } from "../../look";
import { seatDrawingStyles } from "../../seat-drawing-styles";

export const styles = /* CSS */ `
${look}
body {
  max-width: 1240px;
  margin: 0 auto;
  padding: max(16px, env(safe-area-inset-top)) 12px max(40px, env(safe-area-inset-bottom));
}
header p {
  color: var(--quiet);
  font-size: 0.9375rem;
  font-weight: 600;
}
h1 {
  margin: 2px 0 18px;
  font-size: clamp(2rem, 1.4rem + 2.6vw, 3.25rem);
}
h2 {
  margin: 36px 0 10px;
  font-size: 1.25rem;
  font-weight: 650;
  letter-spacing: -0.02em;
}
.none {
  max-width: 32ch;
  margin-bottom: 24px;
}
ul {
  padding: 0;
  list-style: none;
}
li {
  display: grid;
  grid-template-columns: minmax(0, 7.6rem) 4.4rem minmax(0, 1fr);
  gap: 0 8px;
  align-items: baseline;
  padding: 9px 0;
  border-top: 1px solid var(--line);
  overflow-wrap: anywhere;
}
li b {
  font-weight: 650;
  letter-spacing: -0.01em;
}
.where {
  color: var(--petrol);
  font-variant-numeric: tabular-nums;
  font-weight: 650;
}
.mate {
  color: var(--quiet);
}
${seatDrawingStyles}
@media (min-width: 1040px) {
  body {
    padding: 32px 40px 56px;
  }
  main:has(ul) {
    display: grid;
    grid-template-columns: minmax(0, min(58%, 100vh - 190px)) minmax(0, 1fr);
    gap: 56px;
  }
  h1 {
    margin-bottom: 26px;
  }
  h2 {
    margin-top: 0;
  }
  li {
    padding: 4px 0;
  }
}
`;
