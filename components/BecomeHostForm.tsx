import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';

interface BecomeHostFormProps {
  onSuccess?: () => void;
}

const BecomeHostForm: React.FC<BecomeHostFormProps> = ({ onSuccess }) => {
  const { getIdToken } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    whatsapp: '',
    email: '',
    rvDetails: '',
    location: '',
    notes: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const token = await getIdToken();
      if (!token) {
        throw new Error('Not authenticated. Please sign in again.');
      }

      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5001';

      const response = await fetch(`${apiUrl}/api/users/request-host`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: formData.name,
          phone: formData.phone,
          whatsapp: formData.whatsapp,
          email: formData.email,
          rvDetails: formData.rvDetails,
          location: formData.location,
          notes: formData.notes,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to submit host request');
      }

      setSuccess(true);
      if (onSuccess) onSuccess();
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="relative overflow-hidden bg-gradient-to-br from-emerald-50 to-green-50 border-2 border-emerald-200 rounded-3xl p-10 text-center animate-success-appear shadow-2xl">
        <div className="absolute top-0 right-0 w-40 h-40 bg-emerald-200/30 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-40 h-40 bg-green-200/30 rounded-full blur-3xl"></div>

        <div className="relative z-10">
          <div className="text-8xl mb-6 animate-bounce-in">✅</div>
          <h3 className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-green-600 mb-4">
            Request Submitted!
          </h3>
          <p className="text-xl text-emerald-800 mb-6 font-medium">
            Your hosting request has been sent to our concierge team
          </p>

          <div className="bg-white/80 backdrop-blur rounded-2xl p-6 mb-6 shadow-lg border border-emerald-100">
            <p className="text-lg font-bold text-emerald-900 mb-4">What happens next:</p>
            <ul className="text-left space-y-3 text-emerald-700">
              <li className="flex items-start gap-3">
                <span className="text-2xl">📞</span>
                <span>Our admin will reach you via phone or WhatsApp within 24 hours</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-2xl">📸</span>
                <span>We'll arrange professional photography and create your premium listing</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-2xl">🎯</span>
                <span>We handle all bookings, guest communications, and approvals</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="text-2xl">💰</span>
                <span>Receive payments directly after each completed rental</span>
              </li>
            </ul>
          </div>

          <div className="flex items-center justify-center gap-2 text-emerald-600 font-medium">
            <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
            <span>Sit back and relax - we've got this!</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {/* Name Field */}
      <div className="relative group">
        <label
          htmlFor="name"
          className={`block text-sm font-semibold mb-2 transition-all duration-300 ${
            focusedField === 'name' ? 'text-brand-teal' : 'text-gray-700'
          }`}
        >
          Full Name <span className="text-red-500">*</span>
        </label>
        <div className="relative">
          <input
            type="text"
            id="name"
            name="name"
            required
            value={formData.name}
            onChange={handleChange}
            onFocus={() => setFocusedField('name')}
            onBlur={() => setFocusedField(null)}
            className="w-full px-5 py-4 border-2 border-gray-200 rounded-xl focus:ring-4 focus:ring-brand-teal/20 focus:border-brand-teal transition-all duration-300 text-lg bg-white hover:border-gray-300 hover:shadow-md"
            placeholder="John Smith"
          />
          <div className={`absolute bottom-0 left-0 h-0.5 bg-gradient-to-r from-brand-teal to-brand-rust transition-all duration-300 ${
            focusedField === 'name' ? 'w-full' : 'w-0'
          }`}></div>
        </div>
      </div>

      {/* Phone & WhatsApp Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="relative group">
          <label
            htmlFor="phone"
            className={`block text-sm font-semibold mb-2 transition-all duration-300 ${
              focusedField === 'phone' ? 'text-brand-teal' : 'text-gray-700'
            }`}
          >
            📱 Phone Number <span className="text-red-500">*</span>
          </label>
          <input
            type="tel"
            id="phone"
            name="phone"
            required
            value={formData.phone}
            onChange={handleChange}
            onFocus={() => setFocusedField('phone')}
            onBlur={() => setFocusedField(null)}
            className="w-full px-5 py-4 border-2 border-gray-200 rounded-xl focus:ring-4 focus:ring-brand-teal/20 focus:border-brand-teal transition-all duration-300 text-lg bg-white hover:border-gray-300 hover:shadow-md"
            placeholder="+971 50 123 4567"
          />
        </div>

        <div className="relative group">
          <label
            htmlFor="whatsapp"
            className={`block text-sm font-semibold mb-2 transition-all duration-300 ${
              focusedField === 'whatsapp' ? 'text-brand-teal' : 'text-gray-700'
            }`}
          >
            💬 WhatsApp Number <span className="text-red-500">*</span>
          </label>
          <input
            type="tel"
            id="whatsapp"
            name="whatsapp"
            required
            value={formData.whatsapp}
            onChange={handleChange}
            onFocus={() => setFocusedField('whatsapp')}
            onBlur={() => setFocusedField(null)}
            className="w-full px-5 py-4 border-2 border-gray-200 rounded-xl focus:ring-4 focus:ring-brand-teal/20 focus:border-brand-teal transition-all duration-300 text-lg bg-white hover:border-gray-300 hover:shadow-md"
            placeholder="+971 50 123 4567"
          />
        </div>
      </div>

      {/* Email Field */}
      <div className="relative group">
        <label
          htmlFor="email"
          className={`block text-sm font-semibold mb-2 transition-all duration-300 ${
            focusedField === 'email' ? 'text-brand-teal' : 'text-gray-700'
          }`}
        >
          📧 Email Address <span className="text-red-500">*</span>
        </label>
        <input
          type="email"
          id="email"
          name="email"
          required
          value={formData.email}
          onChange={handleChange}
          onFocus={() => setFocusedField('email')}
          onBlur={() => setFocusedField(null)}
          className="w-full px-5 py-4 border-2 border-gray-200 rounded-xl focus:ring-4 focus:ring-brand-teal/20 focus:border-brand-teal transition-all duration-300 text-lg bg-white hover:border-gray-300 hover:shadow-md"
          placeholder="john@example.com"
        />
      </div>

      {/* RV Details */}
      <div className="relative group">
        <label
          htmlFor="rvDetails"
          className={`block text-sm font-semibold mb-2 transition-all duration-300 ${
            focusedField === 'rvDetails' ? 'text-brand-teal' : 'text-gray-700'
          }`}
        >
          🚐 RV/Camper Details <span className="text-red-500">*</span>
        </label>
        <textarea
          id="rvDetails"
          name="rvDetails"
          rows={4}
          required
          value={formData.rvDetails}
          onChange={handleChange}
          onFocus={() => setFocusedField('rvDetails')}
          onBlur={() => setFocusedField(null)}
          className="w-full px-5 py-4 border-2 border-gray-200 rounded-xl focus:ring-4 focus:ring-brand-teal/20 focus:border-brand-teal transition-all duration-300 text-lg bg-white hover:border-gray-300 hover:shadow-md resize-none"
          placeholder="Type, Year, Make, Model, Size, Capacity, Special Features..."
        />
        <p className="text-xs text-gray-500 mt-2 italic">
          Example: 2022 Thor Class C Motorhome, 30ft, Sleeps 6, Full Kitchen, Solar Panels
        </p>
      </div>

      {/* Location Field */}
      <div className="relative group">
        <label
          htmlFor="location"
          className={`block text-sm font-semibold mb-2 transition-all duration-300 ${
            focusedField === 'location' ? 'text-brand-teal' : 'text-gray-700'
          }`}
        >
          📍 RV Location <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          id="location"
          name="location"
          required
          value={formData.location}
          onChange={handleChange}
          onFocus={() => setFocusedField('location')}
          onBlur={() => setFocusedField(null)}
          className="w-full px-5 py-4 border-2 border-gray-200 rounded-xl focus:ring-4 focus:ring-brand-teal/20 focus:border-brand-teal transition-all duration-300 text-lg bg-white hover:border-gray-300 hover:shadow-md"
          placeholder="Dubai, UAE"
        />
      </div>

      {/* Additional Notes */}
      <div className="relative group">
        <label
          htmlFor="notes"
          className={`block text-sm font-semibold mb-2 transition-all duration-300 ${
            focusedField === 'notes' ? 'text-brand-teal' : 'text-gray-700'
          }`}
        >
          📝 Additional Notes (Optional)
        </label>
        <textarea
          id="notes"
          name="notes"
          rows={3}
          value={formData.notes}
          onChange={handleChange}
          onFocus={() => setFocusedField('notes')}
          onBlur={() => setFocusedField(null)}
          className="w-full px-5 py-4 border-2 border-gray-200 rounded-xl focus:ring-4 focus:ring-brand-teal/20 focus:border-brand-teal transition-all duration-300 text-lg bg-white hover:border-gray-300 hover:shadow-md resize-none"
          placeholder="Any special conditions, preferred rental price, availability, etc."
        />
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-gradient-to-r from-red-50 to-pink-50 border-2 border-red-200 rounded-2xl p-5 text-red-700 flex items-center gap-3 animate-shake shadow-lg">
          <span className="text-2xl">⚠️</span>
          <span className="font-medium">{error}</span>
        </div>
      )}

      {/* Submit Button */}
      <button
        type="submit"
        disabled={loading}
        className="group relative w-full px-8 py-5 bg-gradient-to-r from-brand-teal to-brand-rust text-white rounded-2xl hover:shadow-2xl transition-all duration-500 disabled:opacity-50 disabled:cursor-not-allowed font-bold text-xl overflow-hidden transform hover:scale-[1.02] active:scale-[0.98]"
      >
        <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/25 to-white/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000"></div>
        <span className="relative z-10 flex items-center justify-center gap-3">
          {loading ? (
            <>
              <div className="animate-spin rounded-full h-6 w-6 border-3 border-white border-t-transparent"></div>
              <span>Submitting Your Request...</span>
            </>
          ) : (
            <>
              <span>📤</span>
              <span>Submit Hosting Request</span>
            </>
          )}
        </span>
      </button>

      <style>{`
        @keyframes success-appear {
          0% {
            opacity: 0;
            transform: scale(0.9) translateY(20px);
          }
          50% {
            transform: scale(1.05);
          }
          100% {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }
        @keyframes bounce-in {
          0% {
            transform: scale(0);
          }
          50% {
            transform: scale(1.2);
          }
          100% {
            transform: scale(1);
          }
        }
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-5px); }
          75% { transform: translateX(5px); }
        }
        .animate-success-appear {
          animation: success-appear 0.8s ease-out;
        }
        .animate-bounce-in {
          animation: bounce-in 0.6s cubic-bezier(0.68, -0.55, 0.265, 1.55);
        }
        .animate-shake {
          animation: shake 0.3s ease-in-out;
        }
      `}</style>
    </form>
  );
};

export default BecomeHostForm;
