
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import AuthButton from './AuthButton';
import { useI18n } from '../contexts/I18nContext';

interface HeaderProps {
  user: any;
}

const Header: React.FC<HeaderProps> = () => {
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { currentUser } = useAuth();
  const isAuthenticated = !!currentUser;
  const { t, lang, setLang, dir } = useI18n();

  const toggleLanguage = () => {
    setLang(lang === 'en' ? 'ar' : 'en');
  };

  return (
    <header
      className="sticky top-0 z-50 shadow-depth-lg bg-gradient-brown backdrop-blur-sm"
      dir={dir}
    >
      <div className="container mx-auto px-4 sm:px-6 md:px-8 lg:px-10">
        <div className="flex items-center justify-between h-16 md:h-20 lg:h-24">
          <div className="flex-shrink-0 flex items-center gap-2 md:gap-3">
            <Link to="/" className="flex items-center gap-2 md:gap-4 hover:opacity-90 transition-all duration-300 hover:scale-105">
              <img src="/logo.png" alt="DROOBEE" className="h-12 w-12 md:h-16 md:w-16 lg:h-20 lg:w-20 rounded-full shadow-depth-lg border-2 border-white/20" />
              <span className="text-2xl md:text-3xl lg:text-4xl font-black text-white drop-shadow-lg">{t('brand')}</span>
            </Link>
          </div>
          <div className="hidden md:block">
            <div className="ml-10 flex items-baseline space-x-2 gap-1">
              <Link to="/" className="text-white hover:text-brand-sand hover:bg-white/10 px-5 py-3 rounded-xl text-lg font-bold transition-all duration-300">{t('explore')}</Link>
              <Link to="/become-host" className="text-white hover:text-brand-sand hover:bg-white/10 px-5 py-3 rounded-xl text-lg font-bold transition-all duration-300">{t('becomeHost')}</Link>
              {isAuthenticated && (
                <>
                  <Link to="/dashboard/renter" className="text-white hover:text-brand-sand hover:bg-white/10 px-5 py-3 rounded-xl text-lg font-bold transition-all duration-300">{t('myTrips')}</Link>
                  <Link to="/dashboard/host" className="text-white hover:text-brand-sand hover:bg-white/10 px-5 py-3 rounded-xl text-lg font-bold transition-all duration-300">{t('hostDashboard')}</Link>
                </>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 md:gap-4">
            {/* Mobile menu button */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden p-2 rounded-md text-white hover:text-brand-sand hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-white"
            >
              <span className="sr-only">Open main menu</span>
              {isMobileMenuOpen ? (
                <svg className="block h-6 w-6 md:h-8 md:w-8" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="block h-6 w-6 md:h-8 md:w-8" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </button>
            <button
              onClick={toggleLanguage}
              className="px-3 py-2 md:px-4 md:py-2.5 lg:px-6 lg:py-3 rounded-full border-2 border-white/80 text-white text-sm md:text-base lg:text-lg font-extrabold hover:bg-white/20 hover:scale-105 transition-all duration-300 shadow-depth-sm"
            >
              {lang === 'en' ? 'عربي' : 'EN'}
            </button>
            {isAuthenticated && currentUser ? (
              <div className="relative">
                <button
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  className="flex items-center space-x-2 md:space-x-3 px-2 py-2 md:px-4 md:py-2.5 rounded-full bg-white/20 hover:bg-white/30 hover:scale-105 focus:outline-none focus:ring-2 focus:ring-white transition-all duration-300 shadow-depth-sm"
                >
                  <img className="h-8 w-8 md:h-10 md:w-10 rounded-full border-2 border-white shadow-depth-md" src={currentUser.photoURL || ''} alt={currentUser.displayName || ''} />
                  <span className="hidden sm:inline text-sm md:text-base lg:text-lg font-bold text-white">{currentUser.displayName || currentUser.email}</span>
                </button>
                {isUserMenuOpen && (
                  <div className="origin-top-right absolute right-0 mt-3 w-56 rounded-2xl shadow-depth-xl py-2 bg-white ring-1 ring-black ring-opacity-5 z-50">
                    <Link to="/dashboard/renter" className="block px-5 py-3 text-base text-brand-brown-dark hover:bg-brand-sand font-bold transition-colors" onClick={() => setIsUserMenuOpen(false)}>{t('myTrips')}</Link>
                    <Link to="/dashboard/host" className="block px-5 py-3 text-base text-brand-brown-dark hover:bg-brand-sand font-bold transition-colors" onClick={() => setIsUserMenuOpen(false)}>{t('hostDashboard')}</Link>
                    <Link to="/become-host" className="block px-5 py-3 text-base text-brand-brown-dark hover:bg-brand-sand font-bold transition-colors" onClick={() => setIsUserMenuOpen(false)}>{t('becomeHost')}</Link>
                  </div>
                )}
              </div>
            ) : (
              <AuthButton />
            )}
          </div>
        </div>
      </div>

      {/* Mobile menu, show/hide based on menu state. */}
      {isMobileMenuOpen && (
        <div className="md:hidden bg-gradient-brown shadow-depth-lg pb-4">
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
            <Link to="/" className="block px-3 py-2 rounded-md text-base font-medium text-white hover:text-brand-sand hover:bg-white/10" onClick={() => setIsMobileMenuOpen(false)}>{t('explore')}</Link>
            <Link to="/become-host" className="block px-3 py-2 rounded-md text-base font-medium text-white hover:text-brand-sand hover:bg-white/10" onClick={() => setIsMobileMenuOpen(false)}>{t('becomeHost')}</Link>
            {isAuthenticated && (
              <>
                <Link to="/dashboard/renter" className="block px-3 py-2 rounded-md text-base font-medium text-white hover:text-brand-sand hover:bg-white/10" onClick={() => setIsMobileMenuOpen(false)}>{t('myTrips')}</Link>
                <Link to="/dashboard/host" className="block px-3 py-2 rounded-md text-base font-medium text-white hover:text-brand-sand hover:bg-white/10" onClick={() => setIsMobileMenuOpen(false)}>{t('hostDashboard')}</Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;
