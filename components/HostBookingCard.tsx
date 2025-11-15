import React, { useState } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import { format } from 'date-fns';

interface HostBookingCardProps {
  booking: any;
  onUpdate: () => void;
}

const HostBookingCard: React.FC<HostBookingCardProps> = ({ booking, onUpdate }) => {
  const { getAccessTokenSilently } = useAuth0();
  const [loading, setLoading] = useState(false);
  const [showDetails, setShowDetails] = useState(false);

  const handleApprove = async () => {
    if (!confirm('Approve this booking request?')) return;

    setLoading(true);
    try {
      const token = await getAccessTokenSilently();
      const apiUrl = import.meta.env.VITE_API_URL;

      const response = await fetch(`${apiUrl}/bookings/${booking._id}/approve`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        onUpdate();
      } else {
        alert('Failed to approve booking');
      }
    } catch (error) {
      console.error('Error approving booking:', error);
      alert('Failed to approve booking');
    } finally {
      setLoading(false);
    }
  };

  const handleDecline = async () => {
    if (!confirm('Decline this booking request?')) return;

    setLoading(true);
    try {
      const token = await getAccessTokenSilently();
      const apiUrl = import.meta.env.VITE_API_URL;

      const response = await fetch(`${apiUrl}/bookings/${booking._id}/decline`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        onUpdate();
      } else {
        alert('Failed to decline booking');
      }
    } catch (error) {
      console.error('Error declining booking:', error);
      alert('Failed to decline booking');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      pending: 'bg-yellow-100 text-yellow-800 border-yellow-300',
      approved: 'bg-green-100 text-green-800 border-green-300',
      declined: 'bg-red-100 text-red-800 border-red-300',
      cancelled: 'bg-gray-100 text-gray-800 border-gray-300',
      completed: 'bg-blue-100 text-blue-800 border-blue-300',
    };

    return (
      <span className={`px-3 py-1 rounded-full text-xs font-bold border-2 ${styles[status as keyof typeof styles]}`}>
        {status.toUpperCase()}
      </span>
    );
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow border-2 border-gray-100">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-4">
          <img
            src={booking.renterId?.picture || 'https://via.placeholder.com/64'}
            alt={booking.renterId?.name}
            className="w-16 h-16 rounded-full border-4 border-brand-sand"
          />
          <div>
            <h3 className="text-lg font-bold text-brand-charcoal">{booking.renterId?.name}</h3>
            <p className="text-sm text-gray-600">{booking.renterId?.email}</p>
          </div>
        </div>
        {getStatusBadge(booking.status)}
      </div>

      {/* Vehicle Info */}
      <div className="mb-4 p-4 bg-brand-sand rounded-lg">
        <div className="flex items-center gap-3">
          <div className="text-3xl">🚐</div>
          <div className="flex-1">
            <h4 className="font-semibold text-brand-charcoal">{booking.vehicleId?.title}</h4>
            <p className="text-sm text-gray-600">{booking.vehicleId?.type}</p>
          </div>
        </div>
      </div>

      {/* Dates and Price */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div>
          <p className="text-xs text-gray-600 font-semibold mb-1">CHECK-IN</p>
          <p className="font-bold text-brand-teal">{format(new Date(booking.startDate), 'MMM d, yyyy')}</p>
        </div>
        <div>
          <p className="text-xs text-gray-600 font-semibold mb-1">CHECK-OUT</p>
          <p className="font-bold text-brand-teal">{format(new Date(booking.endDate), 'MMM d, yyyy')}</p>
        </div>
      </div>

      {/* Price */}
      <div className="mb-4 p-4 bg-green-50 rounded-lg border-2 border-green-200">
        <div className="flex justify-between items-center">
          <span className="text-sm font-semibold text-gray-700">Total Earnings:</span>
          <span className="text-2xl font-bold text-green-700">${booking.totalPrice.toFixed(2)}</span>
        </div>
        <p className="text-xs text-gray-600 mt-1">{booking.numberOfDays} nights × ${booking.pricePerDay}/night</p>
      </div>

      {/* Guest Details Toggle */}
      <button
        onClick={() => setShowDetails(!showDetails)}
        className="w-full px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg transition text-sm font-semibold mb-4"
      >
        {showDetails ? '↑ Hide Guest Details' : '↓ View Guest Details'}
      </button>

      {showDetails && (
        <div className="mb-4 p-4 bg-blue-50 rounded-lg border-2 border-blue-200 space-y-2 text-sm">
          <div>
            <span className="font-semibold">Phone:</span> {booking.guestDetails?.phone || 'Not provided'}
          </div>
          <div>
            <span className="font-semibold">Number of Guests:</span> {booking.guestDetails?.numberOfGuests}
          </div>
          {booking.specialRequests && (
            <div>
              <span className="font-semibold">Special Requests:</span>
              <p className="mt-1 text-gray-700">{booking.specialRequests}</p>
            </div>
          )}
        </div>
      )}

      {/* Actions */}
      {booking.status === 'pending' && (
        <div className="flex gap-3">
          <button
            onClick={handleApprove}
            disabled={loading}
            className="flex-1 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition font-bold disabled:opacity-50 disabled:cursor-not-allowed"
          >
            ✓ Approve
          </button>
          <button
            onClick={handleDecline}
            disabled={loading}
            className="flex-1 px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition font-bold disabled:opacity-50 disabled:cursor-not-allowed"
          >
            ✕ Decline
          </button>
        </div>
      )}

      {booking.status === 'approved' && (
        <div className="p-4 bg-green-50 rounded-lg border-2 border-green-300 text-center">
          <p className="text-green-800 font-semibold">✓ Booking Confirmed</p>
          <p className="text-sm text-gray-600 mt-1">Guest will arrive on {format(new Date(booking.startDate), 'MMMM d')}</p>
        </div>
      )}
    </div>
  );
};

export default HostBookingCard;
