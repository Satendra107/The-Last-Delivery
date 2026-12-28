// Versioned save file in localStorage (or anything with getItem/setItem).
export const SAVE_KEY = 'the-last-delivery/save';
export const SAVE_VERSION = 2; // 2 added money, upgrades, fuel and condition

export function createSaveStore(storage, key = SAVE_KEY) {
  let readOnly = false; // set when a newer game wrote the save, so it is never overwritten

  return {
    /** The saved object, or null when there is nothing usable. */
    load() {
      try {
        const raw = storage?.getItem(key);
        if (!raw) return null;
        let data = null;
        try {
          data = JSON.parse(raw);
        } catch {
          // handled below as a damaged save
        }
        if (data?.version === SAVE_VERSION) return data;
        if (data?.version === 1) {
          try {
            storage.setItem(`${key}.v1`, raw); // the pre-upgrade save, in case you roll back
          } catch {
            // No room for a copy. Still load the save, or a fresh game would replace it.
          }
          return data;
        }
        if (data?.version > SAVE_VERSION) readOnly = true;
        else storage.setItem(`${key}.backup`, raw); // keep it rather than silently losing it
        return null;
      } catch {
        return null; // storage blocked
      }
    },

    /** False only when we can tell there is no save. */
    exists() {
      try {
        return storage ? storage.getItem(key) !== null : true;
      } catch {
        return true;
      }
    },

    /** False when progress could not be written. */
    save(data) {
      if (readOnly || !storage) return false;
      try {
        storage.setItem(key, JSON.stringify({ version: SAVE_VERSION, ...data }));
        return true;
      } catch {
        return false;
      }
    },
  };
}
