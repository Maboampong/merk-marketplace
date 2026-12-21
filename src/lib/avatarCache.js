// Only authenticated, account-scoped storage reads; no persistent or public cache.
export function createAvatarCache(bucket) {
  let entry;
  function select(id) {
    if (entry?.id !== id) entry = {id, value: undefined, pending: null, revision: 0};
    return entry;
  }
  return {
    load(id) {
      const e = select(id);
      if (e.value !== undefined) return Promise.resolve(e.value);
      if (e.pending) return e.pending;
      const rev = e.revision;
      e.pending = (async () => {
        const {data, error} = await bucket.list(id, {search:'avatar.jpg', limit:100});
        if (error) throw error;
        let blob = null;
        if (data?.some(file => file.name === 'avatar.jpg' && file.id)) {
          const result = await bucket.download(`${id}/avatar.jpg`);
          if (result.error) throw result.error;
          blob = result.data;
        }
        if (entry === e && e.revision === rev) e.value = blob;
        return e.revision === rev ? blob : e.value;
      })().finally(() => { if (e.revision === rev) e.pending = null; });
      return e.pending;
    },
    set(id, blob) { const e = select(id); e.revision++; e.value = blob; e.pending = null; },
    clear() { entry = undefined; }
  };
}
