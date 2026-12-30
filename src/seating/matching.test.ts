import { expect, test } from "vitest";
import { mostPairs } from "./matching";

type Graph = number[][];

function randomGraph(size: number, chance: number): Graph {
  const graph: Graph = Array.from({ length: size }, () => []);
  for (let a = 0; a < size; a++) {
    for (let b = a + 1; b < size; b++) {
      if (Math.random() >= chance) continue;
      graph[a]!.push(b);
      graph[b]!.push(a);
    }
  }
  return graph;
}

/** Tries everything. Slow, but so simple that it can be trusted. */
function mostByTryingAll(graph: Graph, left = graph.map((_, person) => person)): number {
  const [first, ...rest] = left;
  if (first === undefined) return 0;
  const withPartner = graph[first]!.filter((other) => rest.includes(other)).map(
    (other) =>
      1 +
      mostByTryingAll(
        graph,
        rest.filter((person) => person !== other),
      ),
  );
  return Math.max(mostByTryingAll(graph, rest), ...withPartner);
}

const nobody = (graph: Graph) => graph.map(() => -1);
const count = (partners: number[]) => partners.filter((partner) => partner !== -1).length / 2;

test("finds as many pairs as trying every way, in thousands of small groups", () => {
  for (let round = 0; round < 3000; round++) {
    const graph = randomGraph(2 + (round % 8), 0.15 + Math.random() * 0.5);
    const partners = mostPairs(graph, nobody(graph));
    partners.forEach((partner, person) => {
      if (partner === -1) return;
      expect(partners[partner]).toBe(person);
      expect(graph[person]).toContain(partner);
    });
    expect(count(partners), JSON.stringify(graph)).toBe(mostByTryingAll(graph));
  }
});

test("gets around two rings of three joined by one link", () => {
  const graph = [
    [1, 2],
    [0, 2],
    [0, 1, 3],
    [2, 4, 5],
    [3, 5],
    [3, 4],
  ];
  expect(count(mostPairs(graph, nobody(graph)))).toBe(3);
});

test("swaps pairs that are in the way", () => {
  // 1 and 2 have found each other, but then 0 and 3 have nobody.
  const graph = [[1], [0, 2], [1, 3], [2]];
  expect(mostPairs(graph, [-1, 2, 1, -1])).toEqual([1, 0, 3, 2]);
});
