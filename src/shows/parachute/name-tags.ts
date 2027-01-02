// The small names over the chairs.
import * as THREE from "three";
import { canvasOf, worn } from "./look/canvas";
import { ease } from "./movement/curves";
import { ENDING, isWholeClass, type Jump } from "./movement/jump";

function tagOf(name: string) {
  const { canvas, draw } = canvasOf(512, 112);
  draw.font = "600 74px system-ui, sans-serif";
  const width = Math.min(500, draw.measureText(name).width + 52);
  draw.fillStyle = "rgb(16 17 20 / 82%)";
  draw.beginPath();
  draw.roundRect(256 - width / 2, 6, width, 100, 30);
  draw.fill();
  draw.fillStyle = "#fff";
  draw.textAlign = "center";
  draw.textBaseline = "middle";
  draw.fillText(name, 256, 60, 460);
  const material = new THREE.SpriteMaterial({
    map: worn(canvas),
    depthTest: false,
    transparent: true,
    fog: false,
    toneMapped: false,
  });
  const tag = new THREE.Sprite(material);
  tag.scale.set(1.75, 0.383, 1);
  tag.renderOrder = 10;
  return { tag, material };
}

/** `end` is when the last one has landed. */
export function nameTags(names: readonly string[], jumps: readonly Jump[], end: number) {
  const tags = names.map(tagOf);
  return {
    group: new THREE.Group().add(...tags.map(({ tag }) => tag)),
    drawAt(t: number) {
      // Not while the camera looks at the board from behind.
      const isBehind = t > end + 1.7 && t < end + 5.6;
      // When the room becomes a drawing, the names lie down next to each other.
      const flat = ease(t, end + ENDING.drawing, end + 9.2);
      for (const [i, { tag, material }] of tags.entries()) {
        const { land, seat } = jumps[i]!;
        // Seen close by, the big name at the bottom is enough until the end.
        const shown = isWholeClass(jumps)
          ? ease(t, land + 0.1, land + 0.5)
          : ease(t, end + ENDING.drawing, end + 7);
        tag.visible = shown > 0 && !isBehind;
        material.opacity = shown;
        tag.position.set(
          seat.x + (i % 2 ? 0.12 : -0.12),
          seat.y + (1.32 + (i % 2) * 0.36 * (1 - flat)),
          seat.z + -flat * (i % 2 ? 0.28 : 0.72),
        );
      }
    },
  };
}
