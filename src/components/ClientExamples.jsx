import { useTranslation } from 'react-i18next';
import { clientExamples } from '../content/clientExamples';
import VideoButton from './VideoButton';

/** Sites clients : capture d'ordinateur, capture de téléphone posée dessus, texte court et lien. */
export default function ClientExamples({ title }) {
  const { i18n } = useTranslation();
  const lang = i18n.language?.startsWith('en') ? 'en' : 'fr';
  return (
    <section aria-labelledby="client-examples">
      <h2 id="client-examples" className="font-display font-bold text-2xl md:text-3xl text-on-surface mb-8">{title}</h2>
      <div className="flex flex-col gap-14 md:gap-20">
        {clientExamples.map((site, index) => {
          const copy = site[lang];
          return (
            <article key={site.id} className="grid md:grid-cols-12 gap-6 md:gap-10 items-center">
              <div className={`relative md:col-span-8 pr-[9%] pb-[7%] ${index % 2 ? 'md:order-2' : ''}`}>
                <img
                  src={site.desktop} alt={copy.desktopAlt} width="1280" height="800"
                  loading={index ? 'lazy' : 'eager'} decoding="async"
                  className="w-full h-auto rounded-lg border border-white/15"
                />
                <img
                  src={site.mobile} alt={copy.mobileAlt} width="480" height="737" loading="lazy" decoding="async"
                  className="absolute right-0 bottom-0 w-[24%] h-auto rounded-lg md:rounded-xl border-2 md:border-4 border-surface-bright shadow-2xl"
                />
                <VideoButton src={site.video} title={site.name} poster={site.desktop} className={`absolute left-3 bottom-[calc(11%+0.75rem)] md:bottom-[calc(11%+1.25rem)] ${index % 2 ? 'md:left-auto md:right-[calc(24%+1.25rem)]' : 'md:left-5'}`} />
              </div>
              <div className="md:col-span-4">
                <h3 className="font-display font-bold text-2xl text-on-surface">{site.name}</h3>
                <p className="text-secondary font-medium mt-1 mb-4">{copy.trade}</p>
                <p className="text-on-surface-variant leading-relaxed mb-4">{copy.body}</p>
                <a
                  href={site.url} target="_blank" rel="noopener noreferrer"
                  className="inline-block py-2 text-primary font-medium underline underline-offset-4 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
                >
                  {copy.link}
                </a>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
