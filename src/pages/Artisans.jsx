import { useTranslation } from 'react-i18next';
import { artisans, PHONE_HREF, PHONE_LABEL } from '../content/artisans';
import ClientExamples from '../components/ClientExamples';
import ContactForm from '../components/ContactForm';

const focus = 'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary';
const h2 = 'font-display font-bold text-2xl md:text-3xl text-on-surface mb-8';

/** Page simple pour artisans et petites entreprises : c'est le lien donné dans les mails de prospection. */
export default function Artisans() {
  const { i18n } = useTranslation();
  const copy = artisans[i18n.language?.startsWith('en') ? 'en' : 'fr'];
  return (
    <div className="w-full">
      <div className="w-full max-w-6xl mx-auto px-6 pt-8 md:pt-14 flex flex-col gap-20 md:gap-28">
        <header className="max-w-3xl">
          <h1 className="font-display font-bold text-4xl md:text-6xl leading-[1.08] tracking-tight text-balance mb-6">{copy.heading}</h1>
          <p className="text-on-surface-variant text-lg md:text-xl leading-relaxed text-pretty mb-8">{copy.intro}</p>
          <div className="flex flex-col sm:flex-row gap-4">
            <a href={PHONE_HREF} className={`inline-flex items-center justify-center gap-3 rounded-xl bg-secondary text-black font-semibold text-lg px-6 py-4 hover:bg-[#74e8b9] transition-colors ${focus}`}>
              <i aria-hidden="true" className="fa-solid fa-phone text-base" />
              <span>{copy.call} <span className="whitespace-nowrap">{PHONE_LABEL}</span></span>
            </a>
            <a href="#contact" className={`inline-flex items-center justify-center rounded-xl border border-white/25 text-on-surface font-semibold text-lg px-6 py-4 hover:border-primary hover:text-primary transition-colors ${focus}`}>{copy.write}</a>
          </div>
        </header>

        <ClientExamples title={copy.examplesTitle} />

        <section aria-labelledby="artisans-needs">
          <h2 id="artisans-needs" className={h2}>{copy.needsTitle}</h2>
          <div className="grid md:grid-cols-2 gap-x-14">
            {copy.needs.map(([title, body]) => (
              <div key={title} className="border-t border-white/15 py-6">
                <h3 className="font-display font-bold text-xl text-on-surface mb-2">{title}</h3>
                <p className="text-on-surface-variant leading-relaxed">{body}</p>
              </div>
            ))}
          </div>
          <div className="mt-8 rounded-2xl bg-surface-container-low p-6 md:p-8">
            <h3 className="font-display font-bold text-xl text-on-surface mb-2">{copy.toolsTitle}</h3>
            <p className="text-on-surface-variant leading-relaxed mb-3">{copy.toolsBody}</p>
            <ul>
              {copy.tools.map(([name, use, url]) => (
                <li key={name} className="py-1.5 text-on-surface-variant">
                  <a href={url} target="_blank" rel="noopener noreferrer" className={`text-primary font-medium underline underline-offset-4 hover:text-white ${focus}`}>{name}</a>, {use}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="artisans-steps">
          <h2 id="artisans-steps" className={h2}>{copy.stepsTitle}</h2>
          <ol className="grid md:grid-cols-3 gap-8 md:gap-10">
            {copy.steps.map(([title, body], index) => (
              <li key={title}>
                <span aria-hidden="true" className="flex w-10 h-10 items-center justify-center rounded-full bg-secondary/15 text-secondary font-display font-bold text-lg mb-4">{index + 1}</span>
                <h3 className="font-display font-bold text-xl text-on-surface mb-2">{title}</h3>
                <p className="text-on-surface-variant leading-relaxed">{body}</p>
              </li>
            ))}
          </ol>
          <p className="text-on-surface leading-relaxed mt-10">{copy.team}</p>
        </section>
      </div>
      <div className="mt-16 md:mt-20"><ContactForm simple={copy} /></div>
    </div>
  );
}
