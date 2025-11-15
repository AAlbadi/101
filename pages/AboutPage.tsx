import React from 'react';
import { useI18n } from '../contexts/I18nContext';

const AboutPage: React.FC = () => {
  const { t } = useI18n();

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f5ebe0] via-[#e8d5c4] to-[#d5b9a5] py-12 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Hero Section */}
        <div className="text-center mb-12 animate-fade-in">
          <h1 className="text-5xl md:text-6xl font-black text-[#4a3626] mb-4">
            {t('about') || 'About DROOBEE'}
          </h1>
          <p className="text-2xl text-[#6b5742] font-bold">
            Your trusted RV & Camper marketplace
          </p>
        </div>

        {/* Main Content */}
        <div className="bg-white rounded-3xl shadow-depth-xl p-8 md:p-12 mb-8 border-2 border-[#d5b9a5] animate-slide-up">
          {/* Mission Section */}
          <div className="mb-10">
            <h2 className="text-3xl font-black text-[#4a3626] mb-4 flex items-center gap-3">
              <span className="text-4xl">🎯</span>
              Our Mission
            </h2>
            <p className="text-lg text-[#6b5742] leading-relaxed mb-4">
              DROOBEE is transforming the way people experience outdoor adventures by connecting RV and camper owners with travelers seeking unique, authentic experiences across the UAE and beyond.
            </p>
            <p className="text-lg text-[#6b5742] leading-relaxed">
              We believe everyone deserves to explore the beauty of nature, create lasting memories, and discover new horizons - all while enjoying the comfort and freedom of an RV or camper.
            </p>
          </div>

          {/* Story Section */}
          <div className="mb-10">
            <h2 className="text-3xl font-black text-[#4a3626] mb-4 flex items-center gap-3">
              <span className="text-4xl">📖</span>
              Our Story
            </h2>
            <p className="text-lg text-[#6b5742] leading-relaxed mb-4">
              Founded in 2024, DROOBEE was born from a simple idea: making outdoor adventures accessible to everyone. We noticed that many RV owners had vehicles sitting idle, while countless travelers dreamed of exploring the desert, mountains, and coastlines in their own mobile home.
            </p>
            <p className="text-lg text-[#6b5742] leading-relaxed">
              Today, we're proud to connect hundreds of hosts and travelers, creating a community of adventure seekers who value freedom, flexibility, and unforgettable experiences.
            </p>
          </div>

          {/* Values Section */}
          <div className="mb-10">
            <h2 className="text-3xl font-black text-[#4a3626] mb-6 flex items-center gap-3">
              <span className="text-4xl">💎</span>
              Our Values
            </h2>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-gradient-to-br from-[#f5ebe0] to-[#e8d5c4] p-6 rounded-2xl">
                <h3 className="text-xl font-black text-[#4a3626] mb-2">🤝 Trust & Safety</h3>
                <p className="text-[#6b5742]">
                  Every vehicle is verified, and every user is authenticated for your peace of mind.
                </p>
              </div>
              <div className="bg-gradient-to-br from-[#f5ebe0] to-[#e8d5c4] p-6 rounded-2xl">
                <h3 className="text-xl font-black text-[#4a3626] mb-2">🌟 Quality Service</h3>
                <p className="text-[#6b5742]">
                  We provide white-glove concierge service to both hosts and renters.
                </p>
              </div>
              <div className="bg-gradient-to-br from-[#f5ebe0] to-[#e8d5c4] p-6 rounded-2xl">
                <h3 className="text-xl font-black text-[#4a3626] mb-2">🌍 Community First</h3>
                <p className="text-[#6b5742]">
                  Building a supportive community of outdoor enthusiasts and adventure lovers.
                </p>
              </div>
              <div className="bg-gradient-to-br from-[#f5ebe0] to-[#e8d5c4] p-6 rounded-2xl">
                <h3 className="text-xl font-black text-[#4a3626] mb-2">💡 Innovation</h3>
                <p className="text-[#6b5742]">
                  Using technology to make RV rentals seamless, secure, and enjoyable.
                </p>
              </div>
            </div>
          </div>

          {/* Stats Section */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
            <div className="text-center bg-gradient-to-r from-[#8b6f47] to-[#6b5742] text-white p-6 rounded-2xl">
              <div className="text-4xl font-black mb-2">100+</div>
              <div className="text-sm font-bold">RVs Listed</div>
            </div>
            <div className="text-center bg-gradient-to-r from-[#d4a574] to-[#c89865] text-white p-6 rounded-2xl">
              <div className="text-4xl font-black mb-2">500+</div>
              <div className="text-sm font-bold">Happy Travelers</div>
            </div>
            <div className="text-center bg-gradient-to-r from-[#8b6f47] to-[#6b5742] text-white p-6 rounded-2xl">
              <div className="text-4xl font-black mb-2">50+</div>
              <div className="text-sm font-bold">Host Partners</div>
            </div>
            <div className="text-center bg-gradient-to-r from-[#d4a574] to-[#c89865] text-white p-6 rounded-2xl">
              <div className="text-4xl font-black mb-2">4.8⭐</div>
              <div className="text-sm font-bold">Average Rating</div>
            </div>
          </div>

          {/* CTA Section */}
          <div className="text-center bg-gradient-to-r from-[#8b6f47] to-[#6b5742] text-white p-8 rounded-2xl">
            <h2 className="text-3xl font-black mb-4">Join Our Community</h2>
            <p className="text-lg mb-6">
              Whether you're a host or a traveler, we'd love to have you!
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a
                href="/become-host"
                className="px-8 py-4 bg-white text-[#4a3626] rounded-xl font-black text-lg hover:shadow-xl hover:scale-105 transition-all duration-300"
              >
                Become a Host
              </a>
              <a
                href="/"
                className="px-8 py-4 bg-[#d4a574] text-white rounded-xl font-black text-lg hover:shadow-xl hover:scale-105 transition-all duration-300"
              >
                Explore RVs
              </a>
            </div>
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
        .animate-fade-in {
          animation: fade-in 0.8s ease-out;
        }
        .animate-slide-up {
          animation: slide-up 0.8s ease-out 0.2s backwards;
        }
      `}</style>
    </div>
  );
};

export default AboutPage;
