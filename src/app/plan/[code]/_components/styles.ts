import { look } from "../../../_styles/look";
import { roomStyles } from "../../../_styles/room-styles";
import { seatDrawingStyles } from "../../../_styles/seat-drawing-styles";

export const styles = /* CSS */ `
${look}${roomStyles}${seatDrawingStyles}
.plan {
  max-width: 1240px;
  margin: 0 auto;
  padding: max(16px, env(safe-area-inset-top)) 12px max(40px, env(safe-area-inset-bottom));
}
.plan h1 {
  margin: 16px 0 20px;
  font-size: clamp(2rem, 1.4rem + 2.6vw, 3.25rem);
}
h2 {
  margin: 36px 0 10px;
  font-size: 1.25rem;
  font-weight: 600;
  letter-spacing: -0.02em;
}
ul {
  padding: 0;
  list-style: none;
}
li {
  display: grid;
  grid-template-columns: minmax(0, 6.9rem) 4.2rem minmax(0, 1fr);
  gap: 0 8px;
  align-items: baseline;
  padding: 9px 0;
  border-top: 1px solid var(--line);
  overflow-wrap: anywhere;
}
li b {
  font-weight: 600;
  letter-spacing: -0.01em;
}
.where {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
}
.mate {
  color: var(--quiet);
}
@media (min-width: 1040px) {
  .plan {
    padding: 32px 40px 56px;
  }
  .plan main {
    display: grid;
    grid-template-columns: minmax(0, min(58%, max(360px, 100vh - 190px))) minmax(0, 1fr);
    gap: 56px;
  }
  /* Names on turned tables have less space, so the room gets all there is beside the list. */
  .plan main:has(.aside) {
    grid-template-columns: minmax(0, 58%) minmax(0, 1fr);
  }
  .plan h1 {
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
