import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

interface Booking {
  _id: string;
  vehicleId: {
    _id: string;
    title: string;
    type: string;
    images: string[];
    price: number;
    location: any;
  };
  hostId: {
    name: string;
    email: string;
    picture?: string;
  };
  startDate: string;
  endDate: string;
  numberOfDays: number;
  status: string;
  paymentStatus: string;
  totalPrice: number;
  serviceFee: number;
  finalTotal: number;
  createdAt: string;
  guestDetails: {
    name: string;
    email: string;
    phone: string;
    numberOfGuests: number;
  };
}

const MyBookings: React.FC = () => {
  const { getIdToken, currentUser } = useAuth();
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'past' | 'cancelled'>('all');

  useEffect(() => {
    if (!currentUser) {
      navigate('/login');
      return;
    }
    fetchBookings();
  }, [currentUser]);

  const fetchBookings = async () => {
    try {
      const apiUrl = import.meta.env.VITE_API_URL;
      const token = await getIdToken();

      const response = await fetch(`${apiUrl}/renter/my-bookings`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      const data = await response.json();
      setBookings(data.bookings || []);
      setLoading(false);
    } catch (err) {
      console.error('Error fetching bookings:', err);
      setLoading(false);
    }
  };

  const cancelBooking = async (bookingId: string) => {
    if (!confirm('Are you sure you want to cancel this booking?')) return;

    // Note: Using prompt temporarily - should be replaced with proper modal UI
    const reason = prompt('Reason for cancellation (optional):') || 'Changed plans';

    try {
      const apiUrl = import.meta.env.VITE_API_URL;
      const token = await getIdToken();

      const response = await fetch(`${apiUrl}/renter/bookings/${bookingId}/cancel`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ reason })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Failed to cancel booking' }));
        throw new Error(errorData.error || 'Failed to cancel booking');
      }

      const data = await response.json();

      // Show success message with refund info if applicable
      let message = 'Booking cancelled successfully';
      if (data.refund) {
        message += `. Refund of $${data.refund.amount} has been processed.`;
      }

      alert(message);
      fetchBookings();
    } catch (err: any) {
      console.error('Error cancelling booking:', err);
      alert(err.message || 'Failed to cancel booking');
    }
  };

  const getFilteredBookings = () => {
    const now = new Date();

    switch (filter) {
      case 'upcoming':
        return bookings.filter(b => new Date(b.startDate) > now && b.status !== 'cancelled');
      case 'past':
        return bookings.filter(b => new Date(b.endDate) < now);
      case 'cancelled':
        return bookings.filter(b => b.status === 'cancelled');
      default:
        return bookings;
    }
  };

  const filteredBookings = getFilteredBookings();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brand-sand">
        <div className="text-center">
          <div className="text-6xl mb-4 animate-bounce">📋</div>
          <h2 className="text-2xl font-bold text-gray-800">Loading your bookings...</h2>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-sand">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-brand-charcoal mb-2">My Bookings</h1>
          <p className="text-gray-600">View and manage your RV reservations</p>
        </div>

        {/* Filter Tabs */}
        <div className="bg-white rounded-2xl shadow-lg p-2 mb-8 inline-flex gap-2">
          <button
            onClick={() => setFilter('all')}
            className={`px-6 py-3 rounded-xl font-bold transition ${
              filter === 'all'
                ? 'bg-brand-teal text-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            All ({bookings.length})
          </button>
          <button
            onClick={() => setFilter('upcoming')}
            className={`px-6 py-3 rounded-xl font-bold transition ${
              filter === 'upcoming'
                ? 'bg-brand-teal text-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            Upcoming
          </button>
          <button
            onClick={() => setFilter('past')}
            className={`px-6 py-3 rounded-xl font-bold transition ${
              filter === 'past'
                ? 'bg-brand-teal text-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            Past
          </button>
          <button
            onClick={() => setFilter('cancelled')}
            className={`px-6 py-3 rounded-xl font-bold transition ${
              filter === 'cancelled'
                ? 'bg-brand-teal text-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            Cancelled
          </button>
        </div>

        {/* Bookings List */}
        {filteredBookings.length === 0 ? (
          <div className="bg-white rounded-2xl shadow-lg p-12 text-center">
            <div className="text-6xl mb-4">🏕️</div>
            <h3 className="text-2xl font-bold text-gray-800 mb-2">No bookings yet</h3>
            <p className="text-gray-600 mb-6">Start exploring amazing RVs and book your first adventure!</p>
            <button
              onClick={() => navigate('/')}
              className="px-8 py-4 bg-brand-teal text-white rounded-xl font-bold hover:bg-brand-rust transition"
            >
              Explore Vehicles
            </button>
          </div>
        ) : (
          <div className="grid gap-6">
            {filteredBookings.map(booking => (
              <div key={booking._id} className="bg-white rounded-2xl shadow-lg overflow-hidden hover:shadow-xl transition">
                <div className="flex flex-col md:flex-row">
                  {/* Vehicle Image */}
                  <div className="md:w-1/3">
                    <img
                      src={booking.vehicleId.images[0]}
                      alt={booking.vehicleId.title}
                      className="w-full h-64 md:h-full object-cover cursor-pointer"
                      onClick={() => navigate(`/vehicle/${booking.vehicleId._id}`)}
                    />
                  </div>

                  {/* Booking Details */}
                  <div className="flex-1 p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-2xl font-bold text-brand-charcoal mb-2">
                          {booking.vehicleId.title}
                        </h3>
                        <p className="text-gray-600">{booking.vehicleId.type}</p>
                      </div>
                      <span className={`px-4 py-2 rounded-full text-sm font-bold ${
                        booking.status === 'approved' ? 'bg-green-100 text-green-800' :
                        booking.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                        booking.status === 'declined' ? 'bg-red-100 text-red-800' :
                        booking.status === 'cancelled' ? 'bg-gray-100 text-gray-800' :
                        'bg-blue-100 text-blue-800'
                      }`}>
                        {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Check-in</p>
                        <p className="font-bold text-gray-800">
                          {new Date(booking.startDate).toLocaleDateString('en-US', {
                            weekday: 'short',
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric'
                          })}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600 mb-1">Check-out</p>
                        <p className="font-bold text-gray-800">
                          {new Date(booking.endDate).toLocaleDateString('en-US', {
                            weekday: 'short',
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric'
                          })}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                        <span className="text-xl">👤</span>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Host</p>
                        <p className="font-semibold text-gray-800">{booking.hostId.name}</p>
                      </div>
                    </div>

                    <div className="bg-gray-50 rounded-xl p-4 mb-4">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-gray-600">Rental ({booking.numberOfDays} nights)</span>
                        <span className="font-semibold">AED {booking.totalPrice.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-gray-600">Service Fee</span>
                        <span className="font-semibold">AED {booking.serviceFee.toLocaleString()}</span>
                      </div>
                      <div className="border-t border-gray-300 pt-2 mt-2">
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-lg">Total</span>
                          <span className="font-bold text-xl text-brand-rust">
                            AED {booking.finalTotal.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3">
                      <button
                        onClick={() => navigate(`/vehicle/${booking.vehicleId._id}`)}
                        className="flex-1 px-6 py-3 bg-gray-100 text-gray-800 rounded-xl font-bold hover:bg-gray-200 transition"
                      >
                        View Vehicle
                      </button>
                      {booking.status === 'pending' && (
                        <button
                          onClick={() => cancelBooking(booking._id)}
                          className="px-6 py-3 bg-red-500 text-white rounded-xl font-bold hover:bg-red-600 transition"
                        >
                          Cancel Booking
                        </button>
                      )}
                      {booking.status === 'approved' && new Date(booking.startDate) > new Date() && (
                        <button
                          onClick={() => cancelBooking(booking._id)}
                          className="px-6 py-3 bg-orange-500 text-white rounded-xl font-bold hover:bg-orange-600 transition"
                        >
                          Request Cancellation
                        </button>
                      )}
                    </div>

                    {booking.status === 'pending' && (
                      <p className="text-sm text-gray-600 mt-3">
                        ⏳ Waiting for host approval. You'll receive an email once the host responds.
                      </p>
                    )}
                    {booking.status === 'approved' && (
                      <p className="text-sm text-green-600 mt-3">
                        ✅ Your booking is confirmed! Contact the host to arrange pickup details.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyBookings;
