import readCode from "jsqr";
import type { Page } from "./test";

/** What a phone would read from the screen as it looks right now. Null if there is nothing to read. */
export async function scan(page: Page): Promise<string | null> {
  const picture = (await page.screenshot({ scale: "css" })).toString("base64");
  // The browser opens the picture, so no package is needed for that.
  const { greys, width, height } = await page.evaluate(async (png) => {
    const image = new Image();
    image.src = `data:image/png;base64,${png}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const pen = canvas.getContext("2d")!;
    pen.drawImage(image, 0, 0);
    const { data } = pen.getImageData(0, 0, image.width, image.height);
    // One letter for each dot is much faster to send than a list of numbers.
    let letters = "";
    for (let i = 0; i < data.length; i += 4) letters += data[i]! > 127 ? "1" : "0";
    return { greys: letters, width: image.width, height: image.height };
  }, picture);
  const dots = new Uint8ClampedArray(greys.length * 4).fill(255);
  Array.from(greys, (grey, i) => grey === "0" && dots.fill(0, i * 4, i * 4 + 3));
  return readCode(dots, width, height)?.data ?? null;
}
