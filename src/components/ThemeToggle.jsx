import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getTheme, setTheme } from '../utils/theme';

/** Ampoule du pied de page : passe le site du thème sombre au thème clair, et retour. */
export default function ThemeToggle() {
  const { t } = useTranslation();
  const [theme, setLocalTheme] = useState(getTheme);
  const next = theme === 'light' ? 'dark' : 'light';
  const label = t(`footer.theme_${next}`);

  const toggle = () => {
    setTheme(next);
    setLocalTheme(next);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      title={label}
      aria-label={label}
      className="w-7 h-7 -my-[4.5px] rounded-md inline-flex items-center justify-center text-on-surface-variant/70 hover:text-primary hover:scale-125 focus-visible:outline-2 focus-visible:outline-primary transition-all duration-300 cursor-pointer"
    >
      <i className="fa-solid fa-lightbulb text-xs" aria-hidden="true" />
    </button>
  );
}
