// Pictures that are drawn when the show starts, instead of being fetched.
import * as THREE from "three";

export type Draw = CanvasRenderingContext2D;

/** An empty canvas to draw on. */
export function canvasOf(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return { canvas, draw: canvas.getContext("2d")! };
}

/** What is on a canvas, as something a surface can wear. It is repeated if it is too small. */
export function worn(
  canvas: HTMLCanvasElement,
  { repeated = false, sharp = false }: { repeated?: boolean; sharp?: boolean } = {},
) {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  if (repeated) {
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
  }
  // Also when it is seen from the side.
  if (sharp) texture.anisotropy = 8;
  return texture;
}

/** Something flat that is drawn, such as a sheet of paper. */
export function drawn(width: number, height: number, paint: (draw: Draw) => void) {
  const { canvas, draw } = canvasOf(width, height);
  paint(draw);
  return new THREE.MeshStandardMaterial({ map: worn(canvas, { sharp: true }), roughness: 0.85 });
}
