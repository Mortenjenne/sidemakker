type Loaded = Pick<typeof import("../../../../../../shows/parachute/film"), "openFilm"> & {
  files: Awaited<
    ReturnType<(typeof import("../../../../../../shows/parachute/film"))["fetchFiles"]>
  >;
};

let waiting: Promise<Loaded> | null = null;

async function load(): Promise<Loaded> {
  const { openFilm, fetchFiles } = await import("../../../../../../shows/parachute/film");
  return { openFilm, files: await fetchFiles() };
}

/** The film and what it is made of. It is fetched once, and again if it failed. */
export function fetchFilm(): Promise<Loaded> {
  waiting ??= load().catch((error: unknown) => {
    waiting = null;
    throw error;
  });
  return waiting;
}
