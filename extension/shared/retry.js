// The background worker may still be waking up, so the first question can fail.
export async function retry(task, { delays = [500, 2000, 8000, 30000], isAlive = () => true } = {}) {
  for (let attempt = 0; isAlive(); attempt += 1) {
    try {
      return await task();
    } catch {
      await new Promise((resolve) => setTimeout(resolve, delays[Math.min(attempt, delays.length - 1)]));
    }
  }

  return null;
}
