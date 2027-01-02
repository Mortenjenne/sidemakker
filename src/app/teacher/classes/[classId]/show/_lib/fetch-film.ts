type Loaded = Pick<
  typeof import("../../../../../../shows/parachute/film"),
  "openFilm" | "nobodyIn"
> & {
  files: Awaited<
    ReturnType<(typeof import("../../../../../../shows/parachute/film"))["fetchFiles"]>
  >;
};

let waiting: Promise<Loaded> | null = null;

async function load(): Promise<Loaded> {
  const { openFilm, nobodyIn, fetchFiles } = await import("../../../../../../shows/parachute/film");
  return { openFilm, nobodyIn, files: await fetchFiles() };
}

/** Something must be wrong when it takes longer than this, in milliseconds. */
const TOO_LONG = 30_000;
const tooLong = () =>
  new Promise<never>((_, fail) =>
    setTimeout(() => fail(new Error("The film didn't come.")), TOO_LONG),
  );

/** The film and what it is made of. It is fetched once, and again if it failed. */
export function fetchFilm(): Promise<Loaded> {
  waiting ??= Promise.race([load(), tooLong()]).catch((error: unknown) => {
    waiting = null;
    throw error;
  });
  return waiting;
}
