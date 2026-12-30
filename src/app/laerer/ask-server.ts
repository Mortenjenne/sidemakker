const PATIENCE = 10_000;

/**
 * Sends something to the server and gives its answer: null if it said no, "no answer" if it failed
 * or took so long that something must be wrong. Then the request is cancelled. That is why this is
 * not a server action: those can't be cancelled, and the next one would wait behind it.
 */
export async function askServer<Answer>(
  address: string,
  question: unknown,
): Promise<Answer | null | "no answer"> {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), PATIENCE);
  try {
    const answer = await fetch(address, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(question),
      signal: stop.signal,
    });
    if (answer.status >= 500) return "no answer";
    return answer.ok ? ((await answer.json()) as Answer) : null;
  } catch {
    return "no answer";
  } finally {
    clearTimeout(timer);
  }
}
