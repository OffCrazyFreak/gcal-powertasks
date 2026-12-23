export async function ask(type, payload = {}) {
  const { data, error } = await chrome.runtime.sendMessage({ type, ...payload });

  if (error) throw new Error(error);

  return data;
}
