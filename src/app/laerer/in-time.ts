const PATIENCE = 10_000;

/** What was asked for, or "no answer" if it fails or takes so long that something must be wrong. */
export async function inTime<Answer>(asked: Promise<Answer>): Promise<Answer | "no answer"> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const tooLate = new Promise<"no answer">((resolve) => {
    timer = setTimeout(() => resolve("no answer"), PATIENCE);
  });
  const answer = await Promise.race([asked, tooLate]).catch(() => "no answer" as const);
  clearTimeout(timer);
  return answer;
}
