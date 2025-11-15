import React, { useState } from 'react';
import { useI18n } from '../contexts/I18nContext';

const HelpPage: React.FC = () => {
  const { t } = useI18n();
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const faqs = [
    {
      category: "Getting Started",
      icon: "🚀",
      questions: [
        {
          q: "How do I book an RV on DROOBEE?",
          a: "Simply browse our listings, select your desired dates, and click 'Book Now'. You'll need to create an account and complete payment to confirm your booking."
        },
        {
          q: "Is there a minimum rental period?",
          a: "Most RVs have a minimum rental of 1-2 nights, but this varies by host. Check the listing details for specific requirements."
        },
        {
          q: "What do I need to rent an RV?",
          a: "You'll need a valid driver's license, be at least 25 years old, and have a payment method on file."
        }
      ]
    },
    {
      category: "For Renters",
      icon: "🏕️",
      questions: [
        {
          q: "What's included in the rental?",
          a: "Basic rental includes the RV, standard insurance, and basic amenities. Additional items like camping gear, GPS, or delivery service may be available as add-ons."
        },
        {
          q: "Can I cancel my booking?",
          a: "Yes, cancellation policies vary by host. Most offer full refunds if cancelled 7+ days before check-in. Check your booking details for specific terms."
        },
        {
          q: "What if something breaks during my trip?",
          a: "Contact your host immediately. For roadside assistance, call the number provided in your booking confirmation. Basic insurance covers accidental damage."
        }
      ]
    },
    {
      category: "For Hosts",
      icon: "🚐",
      questions: [
        {
          q: "How do I list my RV?",
          a: "Click 'Become a Host', fill out the form with your RV details, and our team will contact you within 24 hours to complete the listing process."
        },
        {
          q: "How much can I earn?",
          a: "Earnings depend on your RV type, location, and availability. On average, hosts earn AED 2,000-5,000 per month. We take a 10% service fee."
        },
        {
          q: "Am I protected if something happens to my RV?",
          a: "Yes! All bookings include comprehensive insurance covering theft, accidents, and damage. You also get identity verification for all renters."
        }
      ]
    },
    {
      category: "Payments & Insurance",
      icon: "💳",
      questions: [
        {
          q: "When do I pay for my booking?",
          a: "Payment is processed when you confirm your booking. A security deposit is also held and returned after the trip if there's no damage."
        },
        {
          q: "What insurance is included?",
          a: "All rentals include basic liability insurance. Additional coverage options are available during booking."
        },
        {
          q: "How do hosts get paid?",
          a: "Hosts receive payment 24 hours after the rental period ends, minus our service fee. Payments are made via bank transfer."
        }
      ]
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f5ebe0] via-[#e8d5c4] to-[#d5b9a5] py-12 px-4">
      <div className="max-w-5xl mx-auto">
        {/* Hero Section */}
        <div className="text-center mb-12 animate-fade-in">
          <h1 className="text-5xl md:text-6xl font-black text-[#4a3626] mb-4">
            {t('help') || 'Help Center'}
          </h1>
          <p className="text-2xl text-[#6b5742] font-bold mb-8">
            Find answers to common questions
          </p>

          {/* Search Bar */}
          <div className="max-w-2xl mx-auto">
            <div className="relative">
              <input
                type="text"
                placeholder="Search for help..."
                className="w-full px-6 py-4 rounded-2xl border-2 border-[#d5b9a5] focus:outline-none focus:ring-4 focus:ring-[#8b6f47]/20 focus:border-[#8b6f47] text-lg"
              />
              <button className="absolute right-2 top-1/2 -translate-y-1/2 px-6 py-2 bg-gradient-to-r from-[#8b6f47] to-[#6b5742] text-white rounded-xl font-bold hover:shadow-lg transition-all">
                Search
              </button>
            </div>
          </div>
        </div>

        {/* FAQ Sections */}
        <div className="space-y-8">
          {faqs.map((section, sectionIdx) => (
            <div key={sectionIdx} className="bg-white rounded-3xl shadow-depth-xl p-6 md:p-8 border-2 border-[#d5b9a5] animate-slide-up" style={{ animationDelay: `${sectionIdx * 0.1}s` }}>
              <h2 className="text-3xl font-black text-[#4a3626] mb-6 flex items-center gap-3">
                <span className="text-4xl">{section.icon}</span>
                {section.category}
              </h2>
              <div className="space-y-4">
                {section.questions.map((faq, idx) => {
                  const faqId = sectionIdx * 100 + idx;
                  return (
                    <div key={idx} className="border-2 border-[#e8d5c4] rounded-xl overflow-hidden">
                      <button
                        onClick={() => setOpenFaq(openFaq === faqId ? null : faqId)}
                        className="w-full px-6 py-4 flex items-center justify-between bg-[#f5ebe0] hover:bg-[#e8d5c4] transition-colors text-left"
                      >
                        <span className="text-lg font-bold text-[#4a3626]">{faq.q}</span>
                        <svg
                          className={`w-6 h-6 text-[#8b6f47] transition-transform ${openFaq === faqId ? 'rotate-180' : ''}`}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                      {openFaq === faqId && (
                        <div className="px-6 py-4 bg-white animate-dropdown">
                          <p className="text-[#6b5742] leading-relaxed">{faq.a}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Contact Support */}
        <div className="mt-12 bg-gradient-to-r from-[#8b6f47] to-[#6b5742] text-white p-8 md:p-12 rounded-3xl text-center animate-fade-in">
          <h2 className="text-3xl font-black mb-4">Still Need Help?</h2>
          <p className="text-lg mb-6">Our support team is here to assist you 24/7</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="/contact"
              className="px-8 py-4 bg-white text-[#4a3626] rounded-xl font-black text-lg hover:shadow-xl hover:scale-105 transition-all duration-300"
            >
              Contact Us
            </a>
            <a
              href="mailto:support@droobee.com"
              className="px-8 py-4 bg-[#d4a574] text-white rounded-xl font-black text-lg hover:shadow-xl hover:scale-105 transition-all duration-300"
            >
              Email Support
            </a>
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
        @keyframes dropdown {
          from { opacity: 0; max-height: 0; }
          to { opacity: 1; max-height: 500px; }
        }
        .animate-fade-in {
          animation: fade-in 0.8s ease-out;
        }
        .animate-slide-up {
          animation: slide-up 0.8s ease-out backwards;
        }
        .animate-dropdown {
          animation: dropdown 0.3s ease-out;
        }
      `}</style>
    </div>
  );
};

export default HelpPage;
