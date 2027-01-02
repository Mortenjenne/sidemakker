import * as THREE from "three";
import { GROUND } from "../look/light";
import type { At } from "../look/shapes";
import type { schoolMaterials } from "./materials";

/** How wide, high and deep a box is, and where its middle is. */
export type Sized = readonly [w: number, h: number, d: number, x: number, y: number, z: number];

/** Where the school is built, and what it is built of. Heights are measured from the ground. */
export class Site {
  readonly group: THREE.Group;
  readonly materials: ReturnType<typeof schoolMaterials>;

  constructor(group: THREE.Group, materials: Site["materials"]) {
    this.group = group;
    this.materials = materials;
  }

  /** One large box. `y` is where it begins. */
  block(
    material: THREE.Material,
    [w, h, d]: At,
    [x, y, z]: At,
    roof: THREE.Material = this.materials.flatRoof,
  ) {
    const sides = [material, material, roof, material, material, material];
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), sides);
    mesh.position.set(x, GROUND + y + h / 2, z);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    this.group.add(mesh);
  }

  /** Many thin boxes of the same material, drawn in one go: windows, bars and steps. */
  many(material: THREE.Material, boxes: readonly Sized[]) {
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, boxes.length);
    const place = new THREE.Matrix4();
    const turn = new THREE.Quaternion();
    boxes.forEach(([w, h, d, x, y, z], i) => {
      const at = new THREE.Vector3(x, GROUND + y, z);
      mesh.setMatrixAt(i, place.compose(at, turn, new THREE.Vector3(w, h, d)));
    });
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);
  }

  /** Something that was measured somewhere else, moved to its place on the map. */
  moved(build: (site: Site) => void, position: At, turn = 0, scale: At = [1, 1, 1]) {
    const [inner, outer] = [new THREE.Group(), new THREE.Group()];
    build(new Site(inner, this.materials));
    outer.add(inner);
    outer.position.set(...position);
    outer.rotation.y = turn;
    outer.scale.set(...scale);
    this.group.add(outer);
  }
}
