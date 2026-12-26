import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import Button from './Button';
import LanguageSwitcher from './LanguageSwitcher';

/**
 * Navbar Component
 * Smart sticky header that hides on scroll down and smoothly reveals on scroll up.
 */
export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      
      if (currentScrollY < 30) {
        setIsVisible(true);
      } else if (currentScrollY > lastScrollY && currentScrollY > 70) {
        // Scrolling DOWN -> hide navbar
        setIsVisible(false);
      } else if (currentScrollY < lastScrollY) {
        // Scrolling UP -> reveal navbar
        setIsVisible(true);
      }

      setLastScrollY(currentScrollY);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [lastScrollY]);

  const siteLinks = [
    { name: t('nav.home'), path: '/' },
    { name: t('nav.artisans'), path: '/artisans' },
    { name: t('nav.services'), path: '/services' },
    { name: t('nav.contact'), path: '/contact' },
    { name: t('nav.portfolio'), path: '/portfolio' },
  ];

  const gameLink = {
    name: t('nav.vacuum') || 'Vacuum Protocol',
    path: '/portfolio/section/gaming',
  };

  const handleLinkClick = (e, link) => {
    setIsOpen(false);
    if (link.isAnchor) {
      if (e) e.preventDefault();
      if (location.pathname === '/') {
        const element = document.getElementById(link.targetId);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth' });
        }
      } else {
        navigate(`/#${link.targetId}`);
      }
    }
  };

  return (
    <nav className={`fixed top-0 left-0 w-full z-50 bg-[#12131b]/95 backdrop-blur-2xl border-b border-white/10 py-4 px-6 md:px-12 flex items-center justify-between transition-transform duration-300 ease-in-out ${
      isVisible ? 'translate-y-0' : '-translate-y-full'
    } shadow-2xl`}>
      {/* Passive Fine Noise Texture background */}
      <div
        className="absolute inset-0 opacity-8 pointer-events-none"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.95' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
          backgroundBlendMode: 'soft-light'
        }}
      />
      {/* Brand Identity / Logo */}
      <Link to="/" className="flex shrink-0 whitespace-nowrap items-center gap-0.5 font-display font-black text-3xl tracking-[0.2em] text-on-surface hover:text-primary transition-colors uppercase">
        <img src="/BknLogo.svg" alt="BKN Tech Logo" className="w-12 h-12" />
        <span>KN Tech</span>
      </Link>

      {/* Desktop Links (Hidden on mobile) */}
      <div className="hidden xl:flex items-center gap-5 min-[1400px]:gap-8">
        {/* Main Agency Links: Accueil, Contact, Portfolio */}
        <div className="flex items-center gap-5 min-[1400px]:gap-8">
          {siteLinks.map((link) => {
            const isActive = link.isAnchor
              ? (location.pathname === '/' && location.hash === `#${link.targetId}`)
              : (location.pathname === link.path);
            return (
              <Link
                key={link.path}
                to={link.path}
                onClick={(e) => handleLinkClick(e, link)}
                className={`relative py-1 font-sans font-semibold text-[11px] uppercase tracking-[0.15em] transition-all duration-150 ${isActive ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface'
                  } group/link`}
              >
                {link.name}
                {/* Responsive underline hover/active effect */}
                <div
                  className={`absolute -bottom-1 left-0 h-px bg-primary transition-all duration-150 ${isActive ? 'w-full' : 'w-0 group-hover/link:w-full'
                    }`}
                />
              </Link>
            );
          })}
        </div>

        {/* Visual Separator between Agency links and Vacuum Protocol */}
        <div className="h-3.5 w-px bg-white/15" />

        {/* Vacuum Protocol Link */}
        {(() => {
          const isActive = location.pathname === gameLink.path;
          return (
            <Link
              to={gameLink.path}
              onClick={(e) => handleLinkClick(e, gameLink)}
              className={`relative py-1 font-sans font-semibold text-[11px] uppercase tracking-[0.15em] transition-all duration-150 flex items-center gap-1.5 ${isActive ? 'text-secondary font-bold' : 'text-on-surface-variant hover:text-secondary'
                } group/link`}
            >
              <i className="fa-solid fa-gamepad text-[11px] text-secondary/80 group-hover/link:text-secondary transition-colors" />
              <span>{gameLink.name}</span>
              <div
                className={`absolute -bottom-1 left-0 h-px bg-secondary transition-all duration-150 ${isActive ? 'w-full' : 'w-0 group-hover/link:w-full'
                  }`}
              />
            </Link>
          );
        })()}
      </div>

      {/* Desktop Utilities */}
      <div className="hidden xl:flex items-center gap-4">
        <LanguageSwitcher />
        <Button variant="primary" href="/contact" className="whitespace-nowrap">
          <svg className="w-3 h-3 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L6 12zm0 0h7.5" />
          </svg>
          {t('nav.cta')}
        </Button>
      </div>

      {/* Mobile Drawer Trigger (Hamburger Button) */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="xl:hidden flex flex-col justify-center items-center w-10 h-10 gap-1.5 z-50 relative cursor-pointer focus:outline-none"
        aria-label="Menu principal"
        aria-expanded={isOpen}
        aria-controls="primary-mobile-menu"
      >
        <span className={`w-6 h-0.5 bg-on-surface transition-all duration-150 ${isOpen ? 'rotate-45 translate-y-[6px]' : ''}`} />
        <span className={`w-6 h-0.5 bg-on-surface transition-all duration-150 ${isOpen ? 'opacity-0' : ''}`} />
        <span className={`w-6 h-0.5 bg-on-surface transition-all duration-150 ${isOpen ? '-rotate-45 -translate-y-[6px]' : ''}`} />
      </button>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
            id="primary-mobile-menu"
            className="absolute top-full left-0 w-full bg-surface-container-low/95 border-b border-white/5 backdrop-blur-xl p-8 flex flex-col items-center gap-6 xl:hidden shadow-2xl z-40"
          >
            <div className="flex flex-col items-center gap-3.5 w-full">
              {siteLinks.map((link) => {
                const isActive = link.isAnchor
                  ? (location.pathname === '/' && location.hash === `#${link.targetId}`)
                  : (location.pathname === link.path);
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    onClick={(e) => handleLinkClick(e, link)}
                    className={`py-1.5 font-sans font-semibold text-xs uppercase tracking-[0.15em] transition-all duration-300 ${isActive ? 'text-primary' : 'text-on-surface-variant hover:text-on-surface'
                      }`}
                  >
                    {link.name}
                  </Link>
                );
              })}

              <div className="h-px w-16 bg-white/15 my-1" />

              <Link
                to={gameLink.path}
                onClick={(e) => handleLinkClick(e, gameLink)}
                className={`py-1.5 font-sans font-semibold text-xs uppercase tracking-[0.15em] transition-all duration-300 flex items-center gap-2 ${location.pathname === gameLink.path ? 'text-secondary font-bold' : 'text-on-surface-variant hover:text-secondary'
                  }`}
              >
                <i className="fa-solid fa-gamepad text-xs text-secondary/80" />
                <span>{gameLink.name}</span>
              </Link>
            </div>

            <div className="h-px w-full bg-white/5" />

            <div className="flex flex-col items-center gap-4 w-full">
              <LanguageSwitcher />
              <Button variant="primary" href="/contact" onClick={() => setIsOpen(false)} className="w-full max-w-[200px]">
                <svg className="w-3 h-3 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L6 12zm0 0h7.5" />
                </svg>
                {t('nav.cta')}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
