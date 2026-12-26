import { useTranslation } from 'react-i18next';
import { useImageLightbox } from '../context/ImageLightboxContext';

/** Bouton « Voir la vidéo » posé sur une image. La vidéo n'est téléchargée qu'au clic. */
export default function VideoButton({ src, title, poster, className = '' }) {
  const { t } = useTranslation();
  const { openLightbox } = useImageLightbox();
  const open = (event) => {
    event.preventDefault();
    event.stopPropagation();
    openLightbox(src, title, poster);
  };
  return (
    <button
      type="button" onClick={open} aria-label={`${t('portfolio.watch_video')} : ${title}`}
      className={`pointer-events-auto inline-flex items-center gap-2 min-h-10 rounded-full bg-primary text-black font-sans font-bold text-[13px] pl-3.5 pr-4 shadow-lg cursor-pointer hover:brightness-110 transition-[filter] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${className}`}
    >
      <svg aria-hidden="true" className="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
      {t('portfolio.watch_video')}
    </button>
  );
}
