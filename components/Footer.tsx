
import React from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '../contexts/I18nContext';

const Footer: React.FC = () => {
  const { t } = useI18n();

  return (
    <footer className="bg-gradient-brown border-t-4 border-[#8b6f47]/30 shadow-inner-glow">
      <div className="container mx-auto py-8 px-6 sm:px-8 lg:px-10">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-lg text-white/90 font-bold">&copy; 2024 DROOBEE, Inc. {t('allRightsReserved')}.</p>
          <div className="flex items-center gap-6">
            <Link to="/about" className="text-lg text-white/80 hover:text-white transition-colors font-bold">{t('about')}</Link>
            <Link to="/help" className="text-lg text-white/80 hover:text-white transition-colors font-bold">{t('help')}</Link>
            <Link to="/contact" className="text-lg text-white/80 hover:text-white transition-colors font-bold">{t('contact')}</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
