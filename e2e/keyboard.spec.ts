import { classOfItsOwn } from "./made-up";
import { middle } from "./seats";
import { expect, isListening, test, type Locator, type Page } from "./test";

const button = (page: Page) => page.getByRole("button", { name: /Giv alle en plads|Bland igen/ });
const seated = (page: Page) => page.locator(".desk .name b");

test("works with the keyboard alone, and the button stays where it is", async ({
  page,
  hasTouch,
}) => {
  await page.goto(await classOfItsOwn("Eksempel"));
  await isListening(page);
  const tabTo = async (control: Locator) => {
    await page.keyboard.press("Tab");
    await expect(control).toBeFocused();
  };
  await tabTo(page.getByRole("button", { name: "Klasser", exact: true }));
  if (!hasTouch) await page.keyboard.press("Enter");
  await tabTo(page.getByRole("button", { name: "Mere om Copy" }));
  await tabTo(page.getByRole("button", { name: "Log ud" }));
  if (!hasTouch) {
    const links = page.getByRole("navigation", { name: "Klasser" }).getByRole("link");
    for (const link of await links.all()) await tabTo(link);
    await tabTo(page.getByRole("link", { name: "Ny klasse" }));
  }
  for (const name of ["Plan", "Elever", "Regler", "Show"])
    await tabTo(page.getByRole("link", { name, exact: true }));
  // All the names together are one stop.
  for (const name of ["Fortryd", "Ret bordene", "Alma"])
    await tabTo(page.getByRole("button", { name }));
  await tabTo(button(page));
  const before = await middle(button(page));
  await page.keyboard.press("Enter");
  await expect(seated(page)).toHaveCount(24);
  await expect(button(page)).toBeFocused();
  // The page is shorter now, and may end in the middle of a pixel.
  const moved = (await middle(button(page))).y - before.y;
  expect(Math.abs(moved)).toBeLessThan(1);
});
