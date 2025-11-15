import React, { useState } from 'react';
import { useI18n } from '../contexts/I18nContext';

const ContactPage: React.FC = () => {
  const { t } = useI18n();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: Send to backend
    console.log('Contact form submitted:', formData);
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      setFormData({ name: '', email: '', phone: '', subject: '', message: '' });
    }, 5000);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#f5ebe0] via-[#e8d5c4] to-[#d5b9a5] flex items-center justify-center px-4">
        <div className="bg-white rounded-3xl shadow-depth-xl p-12 text-center max-w-md border-2 border-emerald-200 animate-success">
          <div className="text-7xl mb-6">✅</div>
          <h2 className="text-4xl font-black text-emerald-600 mb-4">Message Sent!</h2>
          <p className="text-lg text-[#6b5742] mb-6">
            Thank you for contacting us. We'll get back to you within 24 hours.
          </p>
          <a
            href="/"
            className="inline-block px-8 py-3 bg-gradient-to-r from-[#8b6f47] to-[#6b5742] text-white rounded-xl font-bold hover:shadow-lg transition-all"
          >
            Back to Home
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f5ebe0] via-[#e8d5c4] to-[#d5b9a5] py-12 px-4">
      <div className="max-w-5xl mx-auto">
        {/* Hero Section */}
        <div className="text-center mb-12 animate-fade-in">
          <h1 className="text-5xl md:text-6xl font-black text-[#4a3626] mb-4">
            {t('contact') || 'Contact Us'}
          </h1>
          <p className="text-2xl text-[#6b5742] font-bold">
            We'd love to hear from you!
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Contact Form */}
          <div className="bg-white rounded-3xl shadow-depth-xl p-8 border-2 border-[#d5b9a5] animate-slide-left">
            <h2 className="text-3xl font-black text-[#4a3626] mb-6">Send us a message</h2>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-sm font-bold text-[#4a3626] mb-2">
                  Name *
                </label>
                <input
                  type="text"
                  name="name"
                  required
                  value={formData.name}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border-2 border-[#d5b9a5] rounded-xl focus:outline-none focus:ring-4 focus:ring-[#8b6f47]/20 focus:border-[#8b6f47] transition-all"
                  placeholder="John Doe"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-[#4a3626] mb-2">
                  Email *
                </label>
                <input
                  type="email"
                  name="email"
                  required
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border-2 border-[#d5b9a5] rounded-xl focus:outline-none focus:ring-4 focus:ring-[#8b6f47]/20 focus:border-[#8b6f47] transition-all"
                  placeholder="john@example.com"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-[#4a3626] mb-2">
                  Phone
                </label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border-2 border-[#d5b9a5] rounded-xl focus:outline-none focus:ring-4 focus:ring-[#8b6f47]/20 focus:border-[#8b6f47] transition-all"
                  placeholder="+971 50 123 4567"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-[#4a3626] mb-2">
                  Subject *
                </label>
                <select
                  name="subject"
                  required
                  value={formData.subject}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border-2 border-[#d5b9a5] rounded-xl focus:outline-none focus:ring-4 focus:ring-[#8b6f47]/20 focus:border-[#8b6f47] transition-all"
                >
                  <option value="">Select a subject</option>
                  <option value="booking">Booking Inquiry</option>
                  <option value="hosting">Become a Host</option>
                  <option value="support">Customer Support</option>
                  <option value="partnership">Partnership</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-bold text-[#4a3626] mb-2">
                  Message *
                </label>
                <textarea
                  name="message"
                  required
                  rows={5}
                  value={formData.message}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border-2 border-[#d5b9a5] rounded-xl focus:outline-none focus:ring-4 focus:ring-[#8b6f47]/20 focus:border-[#8b6f47] transition-all resize-none"
                  placeholder="Tell us how we can help..."
                />
              </div>

              <button
                type="submit"
                className="w-full px-8 py-4 bg-gradient-to-r from-[#8b6f47] to-[#6b5742] text-white rounded-xl font-black text-lg hover:shadow-depth-xl hover:scale-105 active:scale-95 transition-all duration-300"
              >
                Send Message
              </button>
            </form>
          </div>

          {/* Contact Info */}
          <div className="space-y-6 animate-slide-right">
            {/* Direct Contact */}
            <div className="bg-white rounded-3xl shadow-depth-xl p-8 border-2 border-[#d5b9a5]">
              <h2 className="text-3xl font-black text-[#4a3626] mb-6">Get in Touch</h2>
              <div className="space-y-4">
                <div className="flex items-start gap-4">
                  <div className="text-3xl">📧</div>
                  <div>
                    <div className="font-bold text-[#4a3626]">Email</div>
                    <a href="mailto:support@droobee.com" className="text-[#8b6f47] hover:underline">
                      support@droobee.com
                    </a>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="text-3xl">📱</div>
                  <div>
                    <div className="font-bold text-[#4a3626]">Phone</div>
                    <a href="tel:+971566300939" className="text-[#8b6f47] hover:underline">
                      +971 56 630 0939
                    </a>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="text-3xl">💬</div>
                  <div>
                    <div className="font-bold text-[#4a3626]">WhatsApp</div>
                    <a href="https://wa.me/971566300939" target="_blank" rel="noopener noreferrer" className="text-[#8b6f47] hover:underline">
                      Chat with us
                    </a>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="text-3xl">📍</div>
                  <div>
                    <div className="font-bold text-[#4a3626]">Location</div>
                    <div className="text-[#6b5742]">Dubai, UAE</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Business Hours */}
            <div className="bg-gradient-to-r from-[#8b6f47] to-[#6b5742] rounded-3xl shadow-depth-xl p-8 text-white">
              <h3 className="text-2xl font-black mb-4">Business Hours</h3>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span>Monday - Friday</span>
                  <span className="font-bold">9 AM - 6 PM</span>
                </div>
                <div className="flex justify-between">
                  <span>Saturday</span>
                  <span className="font-bold">10 AM - 4 PM</span>
                </div>
                <div className="flex justify-between">
                  <span>Sunday</span>
                  <span className="font-bold">Closed</span>
                </div>
              </div>
              <div className="mt-4 pt-4 border-t border-white/20">
                <p className="text-sm">
                  💡 Emergency support available 24/7 for active bookings
                </p>
              </div>
            </div>

            {/* FAQ Link */}
            <div className="bg-[#f5ebe0] rounded-3xl shadow-depth-md p-6 border-2 border-[#d5b9a5]">
              <h3 className="text-xl font-black text-[#4a3626] mb-2">Looking for quick answers?</h3>
              <p className="text-[#6b5742] mb-4">Check out our FAQ page for instant help</p>
              <a
                href="/help"
                className="inline-block px-6 py-2 bg-gradient-to-r from-[#8b6f47] to-[#6b5742] text-white rounded-xl font-bold hover:shadow-lg transition-all"
              >
                Visit Help Center →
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
        @keyframes slide-left {
          from { opacity: 0; transform: translateX(-40px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes slide-right {
          from { opacity: 0; transform: translateX(40px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes success {
          from { opacity: 0; transform: scale(0.9); }
          to { opacity: 1; transform: scale(1); }
        }
        .animate-fade-in {
          animation: fade-in 0.8s ease-out;
        }
        .animate-slide-left {
          animation: slide-left 0.8s ease-out 0.2s backwards;
        }
        .animate-slide-right {
          animation: slide-right 0.8s ease-out 0.3s backwards;
        }
        .animate-success {
          animation: success 0.5s ease-out;
        }
      `}</style>
    </div>
  );
};

export default ContactPage;
