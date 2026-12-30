// Seats are a flat list: seats 0 and 1 are table 0, seats 2 and 3 are table 1, and so on.
const REPEAT = 1,
  BROKEN = 1000;

const key = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);

const shuffle = (list, random) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** The pairs who share a table. */
export function neighbours(seats) {
  const pairs = [];
  for (let i = 0; i + 1 < seats.length; i += 2) {
    if (seats[i] && seats[i + 1]) pairs.push([seats[i], seats[i + 1]]);
  }
  return pairs;
}

/** The keep-apart rules this plan breaks. */
export function brokenRules(seats, apart) {
  const together = new Set(neighbours(seats).map(([a, b]) => key(a, b)));
  return apart.filter(([a, b]) => together.has(key(a, b)));
}

/** The pairs who should sit together but don't. */
export function splitPairs(seats, together) {
  const side = new Set(neighbours(seats).map(([a, b]) => key(a, b)));
  return together.filter(([a, b]) => !side.has(key(a, b)));
}

/** Why a new rule can't be added, or null if it can. */
export function ruleProblem(kind, [a, b], rules) {
  const has = (list) => list.some((p) => key(...p) === key(a, b));
  if (a === b) return "same";
  if (has(rules[kind])) return "exists";
  if (has(rules[kind === "apart" ? "together" : "apart"])) return "opposite";
  if (kind === "together" && rules.together.some((p) => p.includes(a) || p.includes(b)))
    return "partner";
  return null;
}

/**
 * Seat everyone at random. Rules about who sits together or apart are never broken quietly:
 * if they can't be followed, ok is false. Repeated neighbours are only avoided when possible.
 */
export function arrange({
  students,
  tables,
  apart,
  together = [],
  previous,
  locked,
  random = Math.random,
}) {
  if (students.length > tables * 2) return { ok: false, reason: "seats" };

  const apartKeys = new Set(apart.map(([a, b]) => key(a, b)));
  const partner = new Map(
    together.flatMap(([a, b]) => [
      [a, b],
      [b, a],
    ]),
  );
  const previousKeys = new Set(
    previous.filter(([a, b]) => partner.get(a) !== b).map(([a, b]) => key(a, b)),
  );
  const lockedSeats = new Set(Object.values(locked));
  const free = students.filter((s) => !(s in locked));

  const pairCost = (a, b) => {
    const split = (s, mate) => (partner.has(s) && partner.get(s) !== mate ? BROKEN : 0);
    const alone = (a ? split(a, b) : 0) + (b ? split(b, a) : 0);
    if (!a || !b) return alone;
    const k = key(a, b);
    return alone + (apartKeys.has(k) ? BROKEN : 0) + (previousKeys.has(k) ? REPEAT : 0);
  };
  const tableCost = (seats, i) => pairCost(seats[i & ~1], seats[i | 1]);
  const totalCost = (seats) => {
    let sum = 0;
    for (let i = 0; i < seats.length; i += 2) sum += tableCost(seats, i);
    return sum;
  };

  // Use as few tables as possible, so at most one student sits alone.
  const pickSeats = () => {
    const used = new Set([...lockedSeats].map((s) => s >> 1));
    for (const t of shuffle([...Array(tables).keys()], random)) {
      if (used.size * 2 >= students.length) break;
      used.add(t);
    }
    return shuffle(
      [...used].flatMap((t) => [t * 2, t * 2 + 1]).filter((s) => !lockedSeats.has(s)),
      random,
    );
  };

  let best = null,
    bestCost = Infinity;
  for (let attempt = 0; attempt < 80 && bestCost > 0; attempt++) {
    const seats = Array(tables * 2).fill(null);
    for (const [s, seat] of Object.entries(locked)) seats[seat] = s;
    const open = pickSeats();
    free.forEach((s, i) => {
      seats[open[i]] = s;
    });

    let cost = totalCost(seats);
    for (let step = 0; step < 60 && cost > 0; step++) {
      const bad = open.filter((i) => tableCost(seats, i) > 0);
      if (!bad.length) break;
      const from = bad[Math.floor(random() * bad.length)];
      for (const to of shuffle(open, random)) {
        if (to >> 1 === from >> 1) continue;
        const before = tableCost(seats, from) + tableCost(seats, to);
        [seats[from], seats[to]] = [seats[to], seats[from]];
        const after = tableCost(seats, from) + tableCost(seats, to);
        if (after < before) {
          cost += after - before;
          break;
        }
        [seats[from], seats[to]] = [seats[to], seats[from]];
      }
    }
    if (cost < bestCost) {
      best = seats;
      bestCost = cost;
    }
  }
  return bestCost >= BROKEN
    ? { ok: false, reason: "rules", seats: best }
    : { ok: true, seats: best };
}
