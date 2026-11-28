// Local supplementary data loader: works with both file:// and HTTP.
(() => {
  const data = window.MANUART_LOCAL_DATA = Object.create(null);
  const pending = new Map();
  window.loadLocalData = url => {
    const key = String(url).split(/[?#]/)[0];
    if (!/^assets\/[^:]+\.(json|vtt)$/.test(key) || key.includes('..')) {
      return Promise.reject(new Error('Invalid local data path: ' + key));
    }
    if (!pending.has(key)) pending.set(key, new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = key.replace(/\.(json|vtt)$/, '.js') + '?v=57';
      script.onload = () => {
        script.remove();
        if (Object.hasOwn(data, key)) resolve(data[key]);
        else reject(new Error('Missing local data: ' + key));
      };
      script.onerror = () => { script.remove(); reject(new Error('Could not load ' + key)); };
      document.head.append(script);
    }));
    return pending.get(key).then(value => structuredClone(value));
  };
})();
