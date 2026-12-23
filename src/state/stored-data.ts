const storage = () => globalThis.localStorage as Storage | undefined;

/** Browsers can block storage entirely. Then every access throws. */
export function isStorageBlocked() {
  try {
    storage()?.getItem('ride-your-bike:check');
    return false;
  } catch {
    return true;
  }
}

/** Keeps `content` under a free key next to the original. Returns the key and whether the copy is new. */
export function keepCopy(key: string, content: string) {
  let copyKey = `${key}:beschaedigt`;
  for (let count = 2; ; count += 1) {
    const existing = storage()?.getItem(copyKey) ?? null;
    if (existing === content) return { copyKey, isNew: false };
    if (existing === null) break;
    copyKey = `${key}:beschaedigt-${count}`;
  }
  storage()?.setItem(copyKey, content);
  return { copyKey, isNew: true };
}

/** Moves unreadable data to a copy, so nothing overwrites it. The original goes only after the copy exists. */
export function setAside(key: string) {
  const content = storage()?.getItem(key) ?? null;
  if (content === null) return undefined;
  try {
    const { copyKey } = keepCopy(key, content);
    storage()?.removeItem(key);
    return copyKey;
  } catch (error) {
    console.error(`Für eine Kopie von ${key} fehlt der Platz`, error);
    // Not enough room for both. Free the original first and put it back if the copy still fails.
    storage()?.removeItem(key);
    try {
      return keepCopy(key, content).copyKey;
    } catch (cause) {
      storage()?.setItem(key, content);
      throw cause;
    }
  }
}
