// Redraws can overlap, so only the newest read is shown.
export function latestOnly(read, show) {
  let newest = 0;

  return async () => {
    const turn = ++newest;
    const data = await read();

    if (turn === newest) show(data);
  };
}
