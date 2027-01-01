import { useCallback, useEffect, useRef } from 'react';

const SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
// Clé publique, fournie au build. Vide = contrôle désactivé, ici comme sur le serveur.
const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY;
const WAIT = 60_000; // le temps de cocher la case, quand Cloudflare la montre

let loading;
function loadScript() {
  loading ??= new Promise((resolve, reject) => {
    const script = Object.assign(document.createElement('script'), { src: SRC, async: true });
    script.onload = resolve;
    script.onerror = () => { loading = undefined; script.remove(); reject(new Error('robot_unavailable')); };
    document.head.append(script);
  });
  return loading;
}

/**
 * Contrôle anti-robot de Cloudflare dans `holder`. Rien n'est chargé tant que `active` est faux :
 * une simple visite de la page n'envoie rien à Cloudflare.
 * getToken() rend un jeton à usage unique, ou lève « robot_unavailable ».
 */
export function useTurnstile(holder, active, language) {
  const widget = useRef(null);
  const ready = useRef(null); // promesse du widget affiché

  useEffect(() => {
    if (!SITE_KEY || !active) return;
    let gone = false;
    ready.current = loadScript().then(() => {
      if (gone || !holder.current) return;
      widget.current = window.turnstile.render(holder.current, {
        sitekey: SITE_KEY, action: 'contact', appearance: 'interaction-only', size: 'flexible', language,
        theme: document.documentElement.dataset.theme === 'light' ? 'light' : 'dark',
        'error-callback': () => true, // Cloudflare réessaie seul ; getToken() finit par renoncer
      });
    });
    ready.current.catch(() => {}); // signalé au moment de l'envoi, pas avant
    return () => {
      gone = true;
      if (widget.current) window.turnstile.remove(widget.current);
      widget.current = null;
    };
  }, [holder, active, language]);

  const getToken = useCallback(async () => {
    if (!SITE_KEY) return '';
    await (ready.current ?? Promise.reject(new Error('robot_unavailable')));
    for (const end = Date.now() + WAIT; Date.now() < end;) {
      const token = widget.current && window.turnstile.getResponse(widget.current);
      if (token) return token;
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
    throw new Error('robot_unavailable');
  }, []);
  const reset = useCallback(() => { if (widget.current) window.turnstile.reset(widget.current); }, []);

  return { getToken, reset };
}
