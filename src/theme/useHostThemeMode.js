import { useEffect, useState } from 'react';

const ATTR = 'data-bs-theme';

/** `?theme=dark` (before or after the #) wins, then whatever the host already put on <html>. */
function initialMode() {
  const { search, hash } = window.location;
  const fromUrl = new URLSearchParams(search).get('theme') || new URLSearchParams(hash.split('?')[1] || '').get('theme');
  return (fromUrl || document.documentElement.getAttribute(ATTR)) === 'dark' ? 'dark' : 'light';
}

/** Keeps React and <html data-bs-theme> in step, whichever side changes it. */
export function useHostThemeMode() {
  const [mode, setMode] = useState(initialMode);

  useEffect(() => {
    document.documentElement.setAttribute(ATTR, mode);
  }, [mode]);

  useEffect(() => {
    const observer = new MutationObserver(() => {
      setMode(document.documentElement.getAttribute(ATTR) === 'dark' ? 'dark' : 'light');
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: [ATTR] });
    return () => observer.disconnect();
  }, []);

  return [mode, () => setMode((m) => (m === 'dark' ? 'light' : 'dark'))];
}
