
import React, { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import type { Vehicle, User } from '../types';
import { ICONS } from '../constants';
import Icon from '../components/Icon';
import BookingModal from '../components/BookingModal';
import { useI18n } from '../contexts/I18nContext';

interface VehicleDetailPageProps {
  vehicles: Vehicle[];
  users: User[];
}

const VehicleDetailPage: React.FC<VehicleDetailPageProps> = ({ vehicles, users }) => {
  const { id } = useParams<{ id: string }>();
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const { t, dir } = useI18n();
  const amenitiesIcons = useMemo(() => ({
    default: '🌿',
    'Air Conditioning': '❄️',
    'Full Kitchen': '🍳',
    'WiFi': '📶',
    'Heating': '🔥',
    'Shower': '🚿',
    'Solar Panels': '🔆',
    'Backup Camera': '📹',
  }), []);

  useEffect(() => {
    const loadVehicle = async () => {
      if (!id) {
        setLoading(false);
        return;
      }

      // Check if it's a MongoDB ID (24 char hex)
      const isMongoId = /^[a-f\d]{24}$/i.test(id);

      if (isMongoId) {
        // Fetch from database
        try {
          const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5001';
          const response = await fetch(`${apiUrl}/api/vehicles/${id}`);

          if (!response.ok) {
            throw new Error('Vehicle not found');
          }

          const result = await response.json();
          const data = result.vehicle || result; // Handle both formats

          // Transform API data to match Vehicle type
          const transformedVehicle: Vehicle = {
            id: data._id,
            _id: data._id,
            title: data.title,
            type: data.type,
            pricePerDay: data.price || data.pricePerDay || 0,
            price: data.price || data.pricePerDay || 0, // Alias for compatibility
            location: `${data.location?.city || ''}, ${data.location?.state || ''}`,
            coordinates: data.location?.coordinates || { lat: 0, lng: 0 },
            rating: data.rating?.average || 0,
            reviewCount: data.rating?.count || 0,
            photos: data.images || ['https://picsum.photos/seed/default/1024/768'],
            capacity: data.sleeps || 2,
            sleeps: data.sleeps || 2,
            features: data.amenities || [],
            description: data.description || '',
            addons: [],
            withDriver: false,
            deliveryAvailable: false,
            hostId: data.hostId || data.owner || 'unknown',
          };

          setVehicle(transformedVehicle);
        } catch (err: any) {
          console.error('Error fetching vehicle:', err);
          setError(err.message);
        } finally {
          setLoading(false);
        }
      } else {
        // Use mock data
        const mockVehicle = vehicles.find(v => v.id === id);
        setVehicle(mockVehicle || null);
        setLoading(false);
      }
    };

    loadVehicle();
  }, [id, vehicles]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4 animate-bounce">🚐</div>
          <h2 className="text-2xl font-bold text-gray-800">{t('loadingVehicle')}</h2>
        </div>
      </div>
    );
  }

  if (!vehicle || error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4">🚐</div>
          <h2 className="text-2xl font-bold text-gray-800">{t('vehicleNotFound')}</h2>
          <p className="text-gray-600 mt-2">{t('noLongerAvailable')}</p>
          {error && <p className="text-red-500 mt-2 text-sm">{error}</p>}
        </div>
      </div>
    );
  }

  const host = users.find(u => u.id === vehicle.hostId) || {
    id: 'default-host',
    name: 'Host',
    avatarUrl: 'https://ui-avatars.com/api/?name=Host',
    isVerified: false,
    rating: 5.0,
    reviewCount: 0
  };

  const handleBookingComplete = () => {
    setBookingSuccess(true);
    setTimeout(() => setBookingSuccess(false), 5000);
  };

  return (
    <div className="bg-[#f5ebe0] min-h-screen" dir={dir}>
      {/* Success Banner */}
      {bookingSuccess && (
        <div className="fixed top-20 left-1/2 transform -translate-x-1/2 z-50 animate-bounce">
          <div className="bg-green-500 text-white px-8 py-4 rounded-full shadow-2xl flex items-center gap-3">
            <span className="text-2xl">✓</span>
            <span className="font-bold">{t('bookingRequestSent')}</span>
          </div>
        </div>
      )}

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Back Button */}
        <button
          onClick={() => window.history.back()}
          className="mb-6 flex items-center gap-2 text-[#8b6f47] hover:text-[#d95f02] transition font-semibold"
        >
          <span>{dir === 'rtl' ? '→' : '←'}</span> {t('backToSearch')}
        </button>

        {/* Title and Info */}
        <div className="mb-6">
          <h1 className="text-4xl font-bold text-[#4a3626] mb-3">{vehicle.title}</h1>
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <div className="flex items-center gap-1 bg-white px-3 py-1.5 rounded-full shadow-sm">
              <span className="text-yellow-500"><Icon svg={ICONS.star} /></span>
              <span className="font-bold">{vehicle.rating}</span>
              <span className="text-gray-600">({vehicle.reviewCount} {t('reviews')})</span>
            </div>
            <div className="flex items-center gap-1 bg-white px-3 py-1.5 rounded-full shadow-sm">
              <Icon svg={ICONS.location} className="w-4 h-4"/>
              <span className="font-semibold">{vehicle.location}</span>
            </div>
            <div className="bg-[#d95f02] text-white px-3 py-1.5 rounded-full shadow-sm font-bold">
              ${vehicle.price}/{t('night')}
            </div>
          </div>
        </div>

        {/* Image Gallery - Modern Grid - Mobile Responsive */}
        <div className="grid grid-cols-1 md:grid-cols-4 md:grid-rows-2 gap-3 h-auto md:h-[500px] mb-8">
          <div className="md:col-span-2 md:row-span-2 rounded-2xl overflow-hidden group h-64 md:h-full">
            <img
              src={vehicle.photos[0]}
              alt="Main view"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          </div>
          <div className="md:col-span-1 md:row-span-1 rounded-2xl overflow-hidden group h-48 md:h-full">
            <img
              src={vehicle.photos[1]}
              alt="Interior"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          </div>
          <div className="md:col-span-1 md:row-span-1 rounded-2xl overflow-hidden group h-48 md:h-full">
            <img
              src={vehicle.photos[2]}
              alt="Exterior"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
          </div>
          <div className="md:col-span-2 md:row-span-1 rounded-2xl overflow-hidden group relative h-48 md:h-full">
            <img
              src={vehicle.photos[0]}
              alt="View"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-black bg-opacity-40 flex items-center justify-center">
              <button className="bg-white px-4 py-2 md:px-6 md:py-3 rounded-full font-bold hover:bg-[#f5ebe0] transition text-sm md:text-base">
                + {t('viewAllPhotos')}
              </button>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            {/* Host Info Card */}
            <div className="bg-white rounded-2xl p-6 shadow-lg">
              <div className="flex justify-between items-center">
                <div>
                  <h2 className="text-2xl font-bold text-[#4a3626]">{t('hostedBy')} {host?.name}</h2>
                  <p className="text-gray-600 mt-1 flex items-center gap-2">
                    <span className="text-2xl">👥</span>
                    {t('sleeps')} {vehicle.capacity} · {vehicle.type}
                  </p>
                </div>
                <img
                  src={host?.avatarUrl}
                  alt={host?.name}
                  className="w-20 h-20 rounded-full border-4 border-[#f5ebe0] shadow-md"
                />
              </div>
            </div>

            {/* Features Grid */}
            <div className="bg-gradient-to-br from-[#fdf4e3] via-white to-[#eef6f0] rounded-2xl p-6 shadow-lg border border-[#d8c4a1]">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <p className="text-sm uppercase tracking-[0.3em] text-[#6b4f2f] font-semibold">{t('featuresTitle')}</p>
                  <h3 className="text-3xl font-black text-[#2d4739]">{t('featuresTitle')}</h3>
                </div>
                <span className="text-4xl" role="img" aria-label="camp">🏕️</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {vehicle.features.map(feature => (
                  <div
                    key={feature}
                    className="flex items-center gap-4 p-4 rounded-2xl border border-[#c7d6c3] bg-white/70 backdrop-blur-sm shadow-sm hover:shadow-md transition"
                  >
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#3B7A57] to-[#6BB187] text-white flex items-center justify-center text-2xl">
                      {amenitiesIcons[feature as keyof typeof amenitiesIcons] || amenitiesIcons.default}
                    </div>
                    <div>
                      <p className="text-base font-bold text-[#1f2f2c]">{feature}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Description */}
            <div className="bg-white rounded-2xl p-6 shadow-lg border border-[#d8c4a1]">
              <h3 className="text-2xl font-bold mb-4 text-[#4a3626]">{t('aboutRV')}</h3>
              <p className="text-gray-700 leading-relaxed text-lg">{vehicle.description}</p>
            </div>
          </div>

          {/* Sticky Booking Card */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl p-6 shadow-2xl border-2 border-[#8b6f47] sticky top-24">
              <div className="text-center mb-6">
                <div className="text-5xl font-black text-[#1f3a2c] mb-2">
                  ${vehicle.pricePerDay}
                  <span className="text-lg text-gray-600 font-normal"> / {t('pricePerNight')}</span>
                </div>
                <div className="text-sm text-gray-600 font-semibold tracking-wide flex items-center justify-center gap-2">
                  ⭐ {vehicle.rating} · {vehicle.reviewCount} {t('reviews')}
                </div>
              </div>

              <button
                onClick={() => setIsBookingModalOpen(true)}
                className="w-full py-4 bg-gradient-to-r from-[#d95f02] to-[#c44d02] text-white rounded-xl font-bold text-lg hover:shadow-2xl hover:scale-105 transition-all duration-300 mb-4"
              >
                {t('reserveNow')}
              </button>

              <div className="text-center text-sm text-gray-600">
                {t('notChargedYet')}
              </div>

              <div className="mt-6 pt-6 border-t border-gray-200 space-y-3">
                <div className="flex items-center gap-4 text-sm font-semibold text-[#1f3a2c]">
                  <span className="text-3xl">🌲</span>
                  <span>{t('freeCancellation')}</span>
                </div>
                <div className="flex items-center gap-4 text-sm font-semibold text-[#1f3a2c]">
                  <span className="text-3xl">🔥</span>
                  <span>{t('instantConfirmation')}</span>
                </div>
                <div className="flex items-center gap-4 text-sm font-semibold text-[#1f3a2c]">
                  <span className="text-3xl">🛡️</span>
                  <span>{t('hostVerified')}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Booking Modal */}
      <BookingModal
        vehicle={vehicle}
        isOpen={isBookingModalOpen}
        onClose={() => setIsBookingModalOpen(false)}
        onBookingComplete={handleBookingComplete}
      />
    </div>
  );
};

export default VehicleDetailPage;
