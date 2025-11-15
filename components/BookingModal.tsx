import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import DateRangePicker from './DateRangePicker';
import { differenceInDays } from 'date-fns';
import { useI18n } from '../contexts/I18nContext';

// Initialize Stripe
const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || '');

interface BookingModalProps {
  vehicle: any;
  isOpen: boolean;
  onClose: () => void;
  onBookingComplete: () => void;
}

// Payment Form Component
interface PaymentFormProps {
  paymentIntentId: string;
  bookingData: any;
  onSuccess: () => void;
  onError: (error: string) => void;
}

const PaymentForm: React.FC<PaymentFormProps> = ({ paymentIntentId, bookingData, onSuccess, onError }) => {
  const stripe = useStripe();
  const elements = useElements();
  const { getIdToken } = useAuth();
  const { t } = useI18n();
  const [processing, setProcessing] = useState(false);

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setProcessing(true);
    onError('');

    try {
      // Submit payment to Stripe
      const { error: submitError } = await elements.submit();
      if (submitError) {
        throw new Error(submitError.message);
      }

      const { error: confirmError } = await stripe.confirmPayment({
        elements,
        redirect: 'if_required',
      });

      if (confirmError) {
        throw new Error(confirmError.message);
      }

      // Payment successful - confirm with backend
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5001';
      const token = await getIdToken();

      const response = await fetch(`${apiUrl}/api/payments/confirm-payment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          paymentIntentId,
          guestName: bookingData.guestDetails.name,
          guestEmail: bookingData.guestDetails.email,
          guestPhone: bookingData.guestDetails.phone,
          specialRequests: bookingData.specialRequests,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to confirm booking');
      }

      onSuccess();
    } catch (err: any) {
      onError(err.message || 'Payment failed');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <form onSubmit={handlePaymentSubmit} className="space-y-6">
      <div className="bg-white p-6 rounded-lg border-2 border-gray-200">
        <PaymentElement />
      </div>
      <button
        type="submit"
        disabled={!stripe || processing}
        className="w-full px-8 py-4 bg-gradient-to-r from-[#8b6f47] to-[#6b5742] text-white rounded-xl hover:shadow-depth-xl transition-all duration-300 font-black text-lg shadow-depth-lg disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {processing ? t('processingPayment') : t('completePaymentBook')}
      </button>
    </form>
  );
};

const BookingModal: React.FC<BookingModalProps> = ({ vehicle, isOpen, onClose, onBookingComplete }) => {
  const { currentUser, getIdToken } = useAuth();
  const { t, dir } = useI18n();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [bookedDates, setBookedDates] = useState<Array<{ start: Date; end: Date }>>([]);
  const [step, setStep] = useState(1); // 1: dates, 2: details, 3: payment
  const [clientSecret, setClientSecret] = useState('');
  const [paymentIntentId, setPaymentIntentId] = useState('');

  const [bookingData, setBookingData] = useState({
    dateRange: { from: undefined as Date | undefined, to: undefined as Date | undefined },
    guestDetails: {
      name: currentUser?.displayName || '',
      email: currentUser?.email || '',
      phone: '',
      numberOfGuests: 1,
    },
    specialRequests: '',
  });

  useEffect(() => {
    const vehicleId = vehicle?._id || vehicle?.id;
    const hasValidMongoId = typeof vehicleId === 'string' && /^[a-f\d]{24}$/i.test(vehicleId);
    if (isOpen && hasValidMongoId) {
      fetchBookedDates();
    }
  }, [isOpen, vehicle]);

  const fetchBookedDates = async () => {
    try {
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5001';
      if (!apiUrl) return;
      const vehicleId = vehicle._id || vehicle.id;
      const response = await fetch(`${apiUrl}/api/bookings/booked-dates/${vehicleId}`);
      const data = await response.json();
      setBookedDates(data.bookedDates || []);
    } catch (err) {
      console.error('Failed to fetch booked dates:', err);
    }
  };

  const handleDateChange = (range: { from: Date | undefined; to: Date | undefined }) => {
    setBookingData(prev => ({
      ...prev,
      dateRange: range,
    }));
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    if (name.startsWith('guestDetails.')) {
      const field = name.split('.')[1];
      setBookingData(prev => ({
        ...prev,
        guestDetails: {
          ...prev.guestDetails,
          [field]: field === 'numberOfGuests' ? parseInt(value) || 1 : value,
        },
      }));
    } else {
      setBookingData(prev => ({
        ...prev,
        [name]: value,
      }));
    }
  };

  const calculatePricing = () => {
    if (!bookingData.dateRange.from || !bookingData.dateRange.to) {
      return { numberOfDays: 0, totalPrice: 0, serviceFee: 0, finalTotal: 0 };
    }

    const numberOfDays = differenceInDays(bookingData.dateRange.to, bookingData.dateRange.from);
    const nightly = typeof vehicle.price === 'number' ? vehicle.price : vehicle.pricePerDay;
    const totalPrice = numberOfDays * nightly;
    const serviceFee = totalPrice * 0.10;
    const finalTotal = totalPrice + serviceFee;

    return { numberOfDays, totalPrice, serviceFee, finalTotal };
  };

  // Step 1: Continue to guest details
  const handleContinueToDetails = () => {
    if (!bookingData.dateRange.from || !bookingData.dateRange.to) {
      setError('Please select check-in and check-out dates');
      return;
    }
    setError('');
    setStep(2);
  };

  // Step 2: Create payment intent and continue to payment
  const handleContinueToPayment = async () => {
    console.log('🔵 Continue to Payment clicked');

    if (!bookingData.guestDetails.name || !bookingData.guestDetails.email || !bookingData.guestDetails.phone) {
      setError('Please fill in all required fields');
      console.log('❌ Missing required fields');
      return;
    }

    if (!currentUser) {
      console.log('❌ Not authenticated');
      setError('Please sign in to continue with booking');
      return;
    }

    console.log('✅ Validation passed, creating payment intent...');
    setLoading(true);
    setError('');

    try {
      const apiUrl = import.meta.env.VITE_API_URL;
      const vehicleId = vehicle?._id || vehicle?.id;
      const hasValidMongoId = typeof vehicleId === 'string' && /^[a-f\d]{24}$/i.test(vehicleId);

      console.log('📍 API URL:', apiUrl);
      console.log('📍 Vehicle ID:', vehicleId);
      console.log('📍 Valid Mongo ID:', hasValidMongoId);

      if (!apiUrl) {
        throw new Error('API URL is not configured. Please check your .env file.');
      }

      if (!hasValidMongoId) {
        throw new Error('This vehicle is from mock data. Please use a real vehicle from the database to test booking with payment.');
      }

      console.log('🔑 Getting ID token...');
      const token = await getIdToken();
      if (!token) {
        throw new Error('Failed to get authentication token');
      }
      console.log('✅ Token received');

      const requestBody = {
        vehicleId: vehicleId,
        startDate: bookingData.dateRange.from?.toISOString(),
        endDate: bookingData.dateRange.to?.toISOString(),
        numberOfGuests: bookingData.guestDetails.numberOfGuests,
      };

      console.log('📤 Sending payment intent request:', requestBody);

      // Create payment intent
      const response = await fetch(`${apiUrl}/api/payments/create-payment-intent`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(requestBody),
      });

      console.log('📥 Response status:', response.status);

      const data = await response.json();
      console.log('📥 Response data:', data);

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create payment intent');
      }

      console.log('✅ Payment intent created successfully');
      setClientSecret(data.clientSecret);
      setPaymentIntentId(data.paymentIntentId);
      setStep(3);
      console.log('✅ Moving to step 3');
    } catch (err: any) {
      console.error('❌ Error creating payment intent:', err);
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const pricing = calculatePricing();
  const formatDate = (date?: Date) =>
    date ? date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }) : '—';
  const canContinueFromStep1 = bookingData.dateRange.from && bookingData.dateRange.to;
  const canContinueFromStep2 = bookingData.guestDetails.name && bookingData.guestDetails.email && bookingData.guestDetails.phone;

  const handlePaymentSuccess = () => {
    onBookingComplete();
    onClose();
  };

  const handlePaymentError = (errorMessage: string) => {
    setError(errorMessage);
  };

  // Reset step when modal closes
  useEffect(() => {
    if (!isOpen) {
      setStep(1);
      setClientSecret('');
      setPaymentIntentId('');
      setError('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const stepTitles = [t('selectDates'), t('yourDetails'), t('payment')];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/70 backdrop-blur-sm" dir={dir}>
      <div
        className="fixed inset-0"
        onClick={onClose}
      />
      <div className="flex min-h-screen items-center justify-center px-4 py-8 relative z-10 pointer-events-none">
        <div className="relative max-w-6xl w-full bg-white rounded-2xl shadow-2xl overflow-hidden pointer-events-auto">

          {/* Header */}
          <div className="bg-gradient-to-br from-[#8b6f47] to-[#6b5742] px-8 py-6 relative">
            <button
              onClick={onClose}
              className="absolute top-6 right-6 text-white hover:text-[#f5ebe0] transition text-2xl font-bold w-10 h-10 flex items-center justify-center rounded-full hover:bg-white/10"
            >
              ✕
            </button>
            <h2 className="text-3xl font-black text-white mb-2">{t('bookYourAdventure')}</h2>
            <p className="text-[#f5ebe0] text-lg font-semibold">
              {vehicle.title} • AED {typeof vehicle.price === 'number' ? vehicle.price : vehicle.pricePerDay}/night
            </p>

            {/* Step Indicator */}
            <div className="flex items-center justify-center mt-6 space-x-4">
              {stepTitles.map((title, index) => (
                <div key={index} className="flex items-center">
                  <div className={`flex items-center ${index + 1 < step ? 'text-[#d4a574]' : index + 1 === step ? 'text-white' : 'text-white/40'}`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                      index + 1 < step ? 'bg-[#d4a574]' :
                      index + 1 === step ? 'bg-white/20 ring-2 ring-white' :
                      'bg-white/10'
                    }`}>
                      {index + 1 < step ? '✓' : index + 1}
                    </div>
                    <span className="ml-2 text-sm font-bold">{title}</span>
                  </div>
                  {index < stepTitles.length - 1 && (
                    <div className={`w-12 h-0.5 mx-3 ${index + 1 < step ? 'bg-[#d4a574]' : 'bg-white/20'}`} />
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="p-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Left Column - Always shows calendar and price */}
            <div className="space-y-6">
              {step >= 1 && (
                <div>
                  <DateRangePicker
                    onDateChange={handleDateChange}
                    bookedDates={bookedDates}
                  />
                </div>
              )}

              {/* Price Summary */}
              {pricing.numberOfDays > 0 && (
                <div className="bg-gradient-to-br from-[#8b6f47] to-[#6b5742] p-8 rounded-2xl shadow-depth-xl border-2 border-[#d5b9a5]">
                  <h4 className="text-2xl font-black mb-6 text-white">{t('priceSummary')}</h4>
                  <div className="space-y-4 text-lg">
                    <div className="flex justify-between font-bold text-white">
                      <span>AED {typeof vehicle.price === 'number' ? vehicle.price : vehicle.pricePerDay} × {pricing.numberOfDays} {t('nights')}</span>
                      <span>AED {pricing.totalPrice.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between font-bold text-white">
                      <span>{t('serviceFee')} (10%)</span>
                      <span>AED {pricing.serviceFee.toFixed(2)}</span>
                    </div>
                    <div className="border-t-2 border-white/50 pt-4 flex justify-between text-2xl font-black text-white">
                      <span>{t('total')}</span>
                      <span>AED {pricing.finalTotal.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Right Column - Changes based on step */}
            <div className="space-y-6">
              {/* Step 1: Just the date selection message */}
               {step === 1 && (
                 <div className="space-y-6">
                   <h3 className="text-3xl font-black text-[#4a3626]">{t('selectDates')}</h3>
                   <p className="text-lg text-[#6b5742] font-medium">
                     {t('chooseDates')}
                   </p>

                   <div className="bg-white border-2 border-[#d5b9a5] rounded-3xl p-6 shadow-depth-md flex items-center justify-between">
                     <div>
                       <p className="text-xs uppercase tracking-[0.4em] text-[#8b6f47] font-bold">Check-in</p>
                       <p className="text-2xl font-black text-[#4a3626]">{formatDate(bookingData.dateRange.from)}</p>
                     </div>
                     <div className="text-3xl font-black text-[#8b6f47]">→</div>
                     <div className="text-right">
                       <p className="text-xs uppercase tracking-[0.4em] text-[#8b6f47] font-bold">Check-out</p>
                       <p className="text-2xl font-black text-[#4a3626]">{formatDate(bookingData.dateRange.to)}</p>
                     </div>
                   </div>

                   {error && (
                     <div className="p-4 bg-red-50 border-2 border-red-500 rounded-2xl text-red-700 font-semibold">
                       {error}
                     </div>
                   )}

                   <button
                     onClick={handleContinueToDetails}
                     disabled={!canContinueFromStep1}
                     className="w-full px-8 py-5 bg-gradient-to-r from-[#8b6f47] to-[#6b5742] text-white rounded-2xl text-xl font-black tracking-wide disabled:opacity-40 hover:shadow-depth-lg transition-all duration-300"
                   >
                     {canContinueFromStep1 ? t('continue') : t('tapTwoDates')}
                   </button>
                 </div>
               )}

              {/* Step 2: Guest Details Form */}
              {step === 2 && (
                <div>
                  <h3 className="text-2xl font-black text-[#4a3626] mb-6">{t('yourDetails')}</h3>

                <div className="space-y-5">
                    <div>
                      <label className="block text-sm font-bold text-[#4a3626] mb-2">
                        {t('fullName')} <span className="text-[#d95f02]">*</span>
                      </label>
                      <input
                        type="text"
                        name="guestDetails.name"
                        value={bookingData.guestDetails.name}
                        onChange={handleInputChange}
                        className="w-full px-4 py-3 border-2 border-[#d5b9a5] rounded-lg focus:ring-2 focus:ring-[#8b6f47] focus:border-[#8b6f47] text-base transition-all"
                        placeholder="John Doe"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-[#4a3626] mb-2">
                        {t('email')} <span className="text-[#d95f02]">*</span>
                      </label>
                      <input
                        type="email"
                        name="guestDetails.email"
                        value={bookingData.guestDetails.email}
                        onChange={handleInputChange}
                        className="w-full px-4 py-3 border-2 border-[#d5b9a5] rounded-lg focus:ring-2 focus:ring-[#8b6f47] focus:border-[#8b6f47] text-base transition-all"
                        placeholder="john@example.com"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-[#4a3626] mb-2">
                        {t('phoneNumber')} <span className="text-[#d95f02]">*</span>
                      </label>
                      <input
                        type="tel"
                        name="guestDetails.phone"
                        value={bookingData.guestDetails.phone}
                        onChange={handleInputChange}
                        className="w-full px-4 py-3 border-2 border-[#d5b9a5] rounded-lg focus:ring-2 focus:ring-[#8b6f47] focus:border-[#8b6f47] text-base transition-all"
                        placeholder="+971 50 123 4567"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-[#4a3626] mb-2">
                        {t('numberOfGuests')} <span className="text-[#d95f02]">*</span>
                      </label>
                      <input
                        type="number"
                        name="guestDetails.numberOfGuests"
                        value={bookingData.guestDetails.numberOfGuests}
                        onChange={handleInputChange}
                        min="1"
                        max={vehicle.sleeps}
                        className="w-full px-4 py-3 border-2 border-[#d5b9a5] rounded-lg focus:ring-2 focus:ring-[#8b6f47] focus:border-[#8b6f47] text-base transition-all"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-[#4a3626] mb-2">
                        {t('specialRequests')}
                      </label>
                      <textarea
                        name="specialRequests"
                        value={bookingData.specialRequests}
                        onChange={handleInputChange}
                        rows={3}
                        className="w-full px-4 py-3 border-2 border-[#d5b9a5] rounded-lg focus:ring-2 focus:ring-[#8b6f47] focus:border-[#8b6f47] text-base transition-all resize-none"
                        placeholder={t('specialRequestsPlaceholder')}
                      />
                    </div>
                  </div>

                  {error && (
                    <div className="p-4 bg-red-50 border-2 border-red-500 rounded-lg text-red-700 font-semibold mb-4">
                      {error}
                    </div>
                  )}

                  <div className="flex space-x-4">
                    <button
                      onClick={() => setStep(1)}
                      className="px-6 py-3 bg-[#e8d5c4] text-[#4a3626] rounded-xl hover:bg-[#d5b9a5] transition-all duration-300 font-bold text-base"
                    >
                      {t('back')}
                    </button>
                    <button
                      onClick={handleContinueToPayment}
                      disabled={!canContinueFromStep2 || loading}
                      className="flex-1 px-8 py-4 bg-gradient-to-r from-[#8b6f47] to-[#6b5742] text-white rounded-xl hover:shadow-depth-xl transition-all duration-300 font-black text-lg shadow-depth-lg disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {loading ? t('preparingPayment') : canContinueFromStep2 ? t('continueToPayment') : t('completeForm')}
                    </button>
                  </div>

                  <p className="text-center text-sm text-[#6b5742] font-medium mt-4">
                    {t('securelyProcessed')}
                  </p>
                </div>
              )}

              {/* Step 3: Payment */}
              {step === 3 && clientSecret && (
                <div>
                  <h3 className="text-2xl font-black text-[#4a3626] mb-6">{t('completePayment')}</h3>
                  <p className="text-[#6b5742] mb-6 font-medium text-lg">
                    {t('securedByStripe')}
                  </p>

                  {error && (
                    <div className="p-4 bg-red-50 border-2 border-red-500 rounded-lg text-red-700 font-semibold mb-6">
                      {error}
                    </div>
                  )}

                  <Elements stripe={stripePromise} options={{ clientSecret }}>
                    <PaymentForm
                      paymentIntentId={paymentIntentId}
                      bookingData={bookingData}
                      onSuccess={handlePaymentSuccess}
                      onError={handlePaymentError}
                    />
                  </Elements>

                  <button
                    onClick={() => setStep(2)}
                    className="w-full mt-4 px-6 py-3 bg-[#e8d5c4] text-[#4a3626] rounded-xl hover:bg-[#d5b9a5] transition-all duration-300 font-bold text-base"
                  >
                    {t('backToDetails')}
                  </button>

                  <div className="mt-6 p-4 bg-[#f5ebe0] border-2 border-[#8b6f47] rounded-lg">
                    <p className="text-sm text-[#4a3626] font-bold">
                      <strong>🔒 {t('securePaymentNote')}</strong>
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookingModal;
