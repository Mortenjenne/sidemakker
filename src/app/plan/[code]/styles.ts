import { look } from "../../look";
import { seatDrawingStyles } from "../../seat-drawing-styles";

export const styles = /* CSS */ `
${look}
body {
  max-width: 1240px;
  margin: 0 auto;
  padding: 16px 12px 40px;
}
header p {
  font-weight: 600;
}
h1 {
  margin: 2px 0 18px;
  font-size: clamp(1.75rem, 1.2rem + 2.4vw, 2.75rem);
  font-weight: 500;
  line-height: 1.1;
  letter-spacing: -0.025em;
}
h2 {
  margin: 34px 0 8px;
  font-size: 1.0625rem;
  font-weight: 600;
}
a {
  color: inherit;
}
ul {
  padding: 0;
  list-style: none;
}
li {
  display: grid;
  grid-template-columns: minmax(0, 7.5rem) 4.2rem minmax(0, 1fr);
  gap: 0 8px;
  padding: 7px 0;
  border-top: 1px solid rgb(29 42 53 / 14%);
  overflow-wrap: anywhere;
}
li b {
  font-weight: 600;
}
.where {
  color: var(--red);
  font-weight: 600;
}
${seatDrawingStyles}
@media (min-width: 1040px) {
  body {
    padding: 28px 40px 48px;
  }
  main {
    display: grid;
    grid-template-columns: minmax(0, min(58%, 100vh - 170px)) minmax(0, 1fr);
    gap: 48px;
  }
  h2 {
    margin-top: 0;
  }
  li {
    padding: 3px 0;
  }
}
`;
