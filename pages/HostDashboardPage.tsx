
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import HostBookingCard from '../components/HostBookingCard';

const HostDashboardPage: React.FC = () => {
  const { currentUser, loading: authLoading, getIdToken } = useAuth();
  const navigate = useNavigate();
  const isAuthenticated = !!currentUser;
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'pending' | 'upcoming' | 'past'>('all');

  useEffect(() => {
    if (isAuthenticated) {
      fetchBookings();
    }
  }, [isAuthenticated]);

  const fetchBookings = async () => {
    try {
      const token = await getIdToken();
      const apiUrl = import.meta.env.VITE_API_URL;

      const response = await fetch(`${apiUrl}/bookings/host-bookings`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setBookings(data.bookings || []);
      }
    } catch (error) {
      console.error('Failed to fetch bookings:', error);
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brand-sand">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-brand-teal mx-auto mb-4"></div>
          <p className="text-gray-600 font-semibold">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brand-sand px-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-2xl p-8 text-center">
          <div className="text-6xl mb-4">🏠</div>
          <h2 className="text-3xl font-bold text-brand-charcoal mb-4">Sign In Required</h2>
          <p className="text-gray-600 mb-6">
            Please sign in to manage your hosting dashboard.
          </p>
          <button
            onClick={() => navigate('/')}
            className="w-full px-6 py-3 bg-gradient-to-r from-brand-rust to-brand-terracotta text-white rounded-lg hover:shadow-xl transition font-bold text-lg"
          >
            Sign In
          </button>
        </div>
      </div>
    );
  }

  const pendingBookings = bookings.filter(b => b.status === 'pending');
  const upcomingBookings = bookings.filter(b => b.status === 'approved' && new Date(b.startDate) > new Date());
  const pastBookings = bookings.filter(b => ['completed', 'cancelled', 'declined'].includes(b.status));

  const getFilteredBookings = () => {
    switch (activeTab) {
      case 'pending':
        return pendingBookings;
      case 'upcoming':
        return upcomingBookings;
      case 'past':
        return pastBookings;
      default:
        return bookings;
    }
  };

  const filteredBookings = getFilteredBookings();

  // Calculate total earnings
  const totalEarnings = bookings
    .filter(b => b.status === 'approved' || b.status === 'completed')
    .reduce((sum, b) => sum + (b.totalPrice || 0), 0);

  return (
    <div className="min-h-screen bg-brand-sand">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-brand-charcoal mb-2">Host Dashboard 🏠</h1>
          <p className="text-gray-600">Manage your RV listings and bookings</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div
            className={`bg-white rounded-xl p-6 shadow-lg cursor-pointer transition-all hover:scale-105 ${
              activeTab === 'all' ? 'ring-4 ring-brand-teal' : ''
            }`}
            onClick={() => setActiveTab('all')}
          >
            <div className="text-3xl mb-2">📊</div>
            <div className="text-3xl font-bold text-brand-charcoal">{bookings.length}</div>
            <div className="text-sm text-gray-600 font-semibold">Total Bookings</div>
          </div>

          <div
            className={`bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-xl p-6 shadow-lg cursor-pointer transition-all hover:scale-105 ${
              activeTab === 'pending' ? 'ring-4 ring-yellow-400' : ''
            }`}
            onClick={() => setActiveTab('pending')}
          >
            <div className="text-3xl mb-2">⏳</div>
            <div className="text-3xl font-bold text-yellow-800">{pendingBookings.length}</div>
            <div className="text-sm text-yellow-700 font-semibold">Pending Requests</div>
          </div>

          <div
            className={`bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-6 shadow-lg cursor-pointer transition-all hover:scale-105 ${
              activeTab === 'upcoming' ? 'ring-4 ring-green-400' : ''
            }`}
            onClick={() => setActiveTab('upcoming')}
          >
            <div className="text-3xl mb-2">🎉</div>
            <div className="text-3xl font-bold text-green-800">{upcomingBookings.length}</div>
            <div className="text-sm text-green-700 font-semibold">Upcoming</div>
          </div>

          <div
            className={`bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-6 shadow-lg cursor-pointer transition-all hover:scale-105 ${
              activeTab === 'past' ? 'ring-4 ring-purple-400' : ''
            }`}
            onClick={() => setActiveTab('past')}
          >
            <div className="text-3xl mb-2">💰</div>
            <div className="text-2xl font-bold text-purple-800">${totalEarnings}</div>
            <div className="text-sm text-purple-700 font-semibold">Total Earnings</div>
          </div>
        </div>

        {/* Bookings List */}
        {loading ? (
          <div className="text-center py-16">
            <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-brand-teal mx-auto mb-4"></div>
            <p className="text-gray-600">Loading bookings...</p>
          </div>
        ) : filteredBookings.length > 0 ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filteredBookings.map((booking, index) => (
              <div
                key={booking._id}
                style={{
                  animation: `fadeInUp 0.5s ease-out ${index * 0.1}s both`,
                }}
              >
                <HostBookingCard booking={booking} onUpdate={fetchBookings} />
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-20 bg-white rounded-2xl shadow-lg">
            <div className="text-8xl mb-6">🏕️</div>
            <h3 className="text-2xl font-bold text-gray-800 mb-2">
              {activeTab === 'all' ? 'No bookings yet!' : `No ${activeTab} bookings`}
            </h3>
            <p className="text-gray-600 mb-6">
              {activeTab === 'pending'
                ? "You don't have any pending booking requests"
                : activeTab === 'upcoming'
                ? "No upcoming trips scheduled"
                : activeTab === 'past'
                ? "No past bookings to show"
                : 'Start by listing your RV to receive bookings'}
            </p>
            <Link
              to="/become-host"
              className="inline-block px-8 py-4 bg-gradient-to-r from-brand-rust to-brand-terracotta text-white rounded-xl hover:shadow-2xl transition font-bold text-lg"
            >
              List Your RV 🚐
            </Link>
          </div>
        )}
      </div>

      <style>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(30px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
};

export default HostDashboardPage;
