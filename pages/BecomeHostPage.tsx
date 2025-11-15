import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import BecomeHostForm from '../components/BecomeHostForm';
import { useI18n } from '../contexts/I18nContext';

const BecomeHostPage: React.FC = () => {
  const { currentUser, loading, signInWithGoogle } = useAuth();
  const navigate = useNavigate();
  const { t } = useI18n();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#f5ebe0] via-[#e8d5c4] to-[#d5b9a5]">
        <div className="text-center animate-fade-in">
          <div className="relative">
            <div className="animate-spin rounded-full h-16 w-16 border-4 border-[#8b6f47] border-t-transparent mx-auto mb-4"></div>
            <div className="absolute inset-0 rounded-full h-16 w-16 border-4 border-[#8b6f47] border-opacity-20 mx-auto animate-pulse"></div>
          </div>
          <div className="text-xl text-[#4a3626] font-bold tracking-wide">{t('loadingExperience')}</div>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 bg-gradient-to-br from-[#8b6f47] via-[#6b5742] to-[#4a3626] relative overflow-hidden">
        {/* Animated background elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-1/2 -left-1/2 w-full h-full bg-[#f5ebe0] opacity-5 rounded-full animate-pulse"></div>
          <div className="absolute -bottom-1/2 -right-1/2 w-full h-full bg-[#f5ebe0] opacity-5 rounded-full animate-pulse" style={{ animationDelay: '1s' }}></div>
        </div>

        <div className="max-w-md w-full bg-white/95 backdrop-blur-xl rounded-3xl shadow-2xl p-10 text-center relative z-10 animate-slide-up border border-[#d5b9a5]">
          <div className="text-7xl mb-6 animate-bounce-slow">🏕️</div>
          <h2 className="text-4xl font-black mb-3 text-[#4a3626]">
            {t('beginJourney')}
          </h2>
          <p className="text-[#6b5742] mb-8 text-lg leading-relaxed font-bold">
            {t('joinCommunity')}
          </p>
          <button
            onClick={() => signInWithGoogle()}
            className="group w-full px-8 py-4 bg-gradient-to-r from-[#8b6f47] to-[#6b5742] text-white rounded-2xl hover:shadow-2xl transition-all duration-500 font-bold text-lg flex items-center justify-center gap-3 relative overflow-hidden transform hover:scale-105"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000"></div>
            <svg className="w-6 h-6 relative z-10" viewBox="0 0 24 24">
              <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            <span className="relative z-10">{t('continueWithGoogle')}</span>
          </button>
          <p className="text-sm text-[#8b6f47] mt-6 font-bold">{t('trustedByHosts')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f5ebe0] via-[#e8d5c4] to-[#d5b9a5] py-16 px-4 relative overflow-hidden">
      {/* Floating background decorations */}
      <div className="absolute top-20 left-10 w-72 h-72 bg-[#8b6f47]/10 rounded-full blur-3xl animate-float"></div>
      <div className="absolute bottom-20 right-10 w-96 h-96 bg-[#d4a574]/10 rounded-full blur-3xl animate-float-delayed"></div>

      <div className="max-w-4xl mx-auto relative z-10">
        {/* Hero Section */}
        <div className="text-center mb-12 animate-fade-in">
          <div className="inline-block mb-4">
            <span className="px-6 py-2 bg-gradient-to-r from-[#8b6f47] to-[#6b5742] text-white rounded-full text-lg font-black shadow-lg">
              {t('premiumHostProgram')}
            </span>
          </div>
          <h1 className="text-5xl md:text-6xl font-black text-[#4a3626] mb-4 leading-tight">
            {t('becomeHostTitle')}
          </h1>
          <p className="text-2xl text-[#6b5742] max-w-2xl mx-auto leading-relaxed font-bold">
            {t('becomeHostSubtitle')}
          </p>
        </div>

        {/* Main Form Card */}
        <div className="bg-white backdrop-blur-xl rounded-3xl shadow-2xl p-10 md:p-12 mb-8 border-2 border-[#d5b9a5] animate-slide-up">
          <BecomeHostForm onSuccess={() => navigate('/dashboard/host')} />
        </div>

        {/* Info Cards */}
        <div className="grid md:grid-cols-3 gap-6 animate-fade-in-delayed">
          <div className="bg-gradient-to-br from-[#8b6f47] to-[#6b5742] rounded-2xl p-8 text-white shadow-xl transform hover:scale-105 transition-all duration-300 hover:shadow-2xl">
            <div className="text-5xl mb-4">📞</div>
            <h3 className="text-2xl font-black mb-3">{t('personalContact')}</h3>
            <p className="text-[#f5ebe0] text-lg leading-relaxed font-medium">
              {t('personalContactDesc')}
            </p>
          </div>

          <div className="bg-gradient-to-br from-[#d4a574] to-[#c89865] rounded-2xl p-8 text-white shadow-xl transform hover:scale-105 transition-all duration-300 hover:shadow-2xl">
            <div className="text-5xl mb-4">🚐</div>
            <h3 className="text-2xl font-black mb-3">{t('whiteGloveService')}</h3>
            <p className="text-white/95 text-lg leading-relaxed font-medium">
              {t('whiteGloveServiceDesc')}
            </p>
          </div>

          <div className="bg-gradient-to-br from-[#4a3626] to-[#3d2e20] rounded-2xl p-8 text-white shadow-xl transform hover:scale-105 transition-all duration-300 hover:shadow-2xl">
            <div className="text-5xl mb-4">💰</div>
            <h3 className="text-2xl font-black mb-3">{t('earnEffortlessly')}</h3>
            <p className="text-[#f5ebe0] text-lg leading-relaxed font-medium">
              {t('earnEffortlesslyDesc')}
            </p>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes slide-up {
          from { opacity: 0; transform: translateY(40px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes float {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-20px); }
        }
        @keyframes bounce-slow {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-10px); }
        }
        .animate-fade-in {
          animation: fade-in 0.8s ease-out;
        }
        .animate-fade-in-delayed {
          animation: fade-in 1s ease-out 0.3s backwards;
        }
        .animate-slide-up {
          animation: slide-up 0.8s ease-out 0.2s backwards;
        }
        .animate-float {
          animation: float 6s ease-in-out infinite;
        }
        .animate-float-delayed {
          animation: float 6s ease-in-out infinite 3s;
        }
        .animate-bounce-slow {
          animation: bounce-slow 2s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
};

export default BecomeHostPage;
