// The small names over the chairs.
import * as THREE from "three";
import { canvasOf, worn } from "./look/canvas";
import { ease } from "./movement/curves";
import { ENDING, isWholeClass, type Jump } from "./movement/jump";

/** How wide and high a tag is, in metres. */
const [WIDE, HIGH] = [1.75, 0.383];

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
  tag.renderOrder = 10;
  return { tag, material };
}

/** `end` is when the last one has landed. */
export function nameTags(jumps: readonly Jump[], end: number) {
  const tags = jumps.map(({ name }) => tagOf(name));
  return {
    group: new THREE.Group().add(...tags.map(({ tag }) => tag)),
    drawAt(t: number) {
      // Not while everyone cheers. They come back when the camera rises, and no longer hide each other.
      const away =
        ease(t, end + 1.2, end + 1.7) - ease(t, end + ENDING.drawing + 0.4, end + ENDING.names);
      // When the room becomes a drawing, the names lie down on the floor next to each
      // other. That is where the camera fits the drawing, so they end under the names in it.
      const flat = ease(t, end + ENDING.drawing, end + ENDING.laid);
      for (const [i, { tag, material }] of tags.entries()) {
        const { land, seat, label, side } = jumps[i]!;
        // Seen close by, the big name at the bottom is enough until the end.
        const shown = isWholeClass(jumps)
          ? ease(t, land + 0.1, land + 0.5)
          : ease(t, end + ENDING.drawing, end + 7);
        material.opacity = shown * (1 - away);
        tag.visible = material.opacity > 0;
        tag.scale.set(WIDE, HIGH, 1).multiplyScalar(1 - 0.15 * flat);
        tag.position.set(
          THREE.MathUtils.lerp(seat.x, label.x, flat),
          THREE.MathUtils.lerp(seat.y + 1.32 + side * 0.36, 0, flat),
          THREE.MathUtils.lerp(seat.z, label.z, flat),
        );
      }
    },
  };
}
