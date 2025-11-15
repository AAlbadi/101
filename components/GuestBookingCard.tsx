import React, { useState } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import { format, isPast, isFuture } from 'date-fns';
import { Link } from 'react-router-dom';

interface GuestBookingCardProps {
  booking: any;
  onUpdate: () => void;
}

const GuestBookingCard: React.FC<GuestBookingCardProps> = ({ booking, onUpdate }) => {
  const { getAccessTokenSilently } = useAuth0();
  const [loading, setLoading] = useState(false);
  const [showCancelForm, setShowCancelForm] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  const handleCancel = async () => {
    if (!cancelReason.trim()) {
      alert('Please provide a reason for cancellation');
      return;
    }

    if (!confirm('Are you sure you want to cancel this booking?')) return;

    setLoading(true);
    try {
      const token = await getAccessTokenSilently();
      const apiUrl = import.meta.env.VITE_API_URL;

      const response = await fetch(`${apiUrl}/bookings/${booking._id}/cancel`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ reason: cancelReason }),
      });

      if (response.ok) {
        onUpdate();
        setShowCancelForm(false);
      } else {
        alert('Failed to cancel booking');
      }
    } catch (error) {
      console.error('Error cancelling booking:', error);
      alert('Failed to cancel booking');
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

    const labels = {
      pending: '⏳ AWAITING HOST APPROVAL',
      approved: '✓ CONFIRMED',
      declined: '✕ DECLINED',
      cancelled: 'CANCELLED',
      completed: '✓ COMPLETED',
    };

    return (
      <span className={`px-3 py-1 rounded-full text-xs font-bold border-2 ${styles[status as keyof typeof styles]}`}>
        {labels[status as keyof typeof labels]}
      </span>
    );
  };

  const isUpcoming = booking.status === 'approved' && isFuture(new Date(booking.startDate));
  const canCancel = ['pending', 'approved'].includes(booking.status) && isFuture(new Date(booking.startDate));
  const canReview = booking.status === 'completed' && !booking.reviewByRenter;

  return (
    <div className="bg-white rounded-xl shadow-lg overflow-hidden hover:shadow-2xl transition-all border-2 border-gray-100">
      {/* Vehicle Image */}
      {booking.vehicleId?.images?.[0] && (
        <div className="h-48 bg-gray-200 relative overflow-hidden">
          <img
            src={booking.vehicleId.images[0]}
            alt={booking.vehicleId.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute top-4 right-4">
            {getStatusBadge(booking.status)}
          </div>
        </div>
      )}

      <div className="p-6">
        {/* Vehicle Title */}
        <Link to={`/vehicle/${booking.vehicleId?._id}`} className="group">
          <h3 className="text-xl font-bold text-brand-charcoal group-hover:text-brand-rust transition mb-1">
            {booking.vehicleId?.title}
          </h3>
          <p className="text-sm text-gray-600 mb-4">{booking.vehicleId?.type}</p>
        </Link>

        {/* Dates */}
        <div className="grid grid-cols-2 gap-4 mb-4 p-4 bg-brand-sand rounded-lg">
          <div>
            <p className="text-xs text-gray-600 font-semibold mb-1">CHECK-IN</p>
            <p className="font-bold text-brand-teal">{format(new Date(booking.startDate), 'MMM d, yyyy')}</p>
            <p className="text-xs text-gray-500">{format(new Date(booking.startDate), 'EEEE')}</p>
          </div>
          <div>
            <p className="text-xs text-gray-600 font-semibold mb-1">CHECK-OUT</p>
            <p className="font-bold text-brand-teal">{format(new Date(booking.endDate), 'MMM d, yyyy')}</p>
            <p className="text-xs text-gray-500">{format(new Date(booking.endDate), 'EEEE')}</p>
          </div>
        </div>

        {/* Host Info */}
        <div className="flex items-center gap-3 mb-4 p-3 bg-gray-50 rounded-lg">
          <img
            src={booking.hostId?.picture || 'https://via.placeholder.com/48'}
            alt={booking.hostId?.name}
            className="w-12 h-12 rounded-full border-2 border-brand-teal"
          />
          <div>
            <p className="text-xs text-gray-600 font-semibold">HOST</p>
            <p className="font-semibold text-brand-charcoal">{booking.hostId?.name}</p>
          </div>
        </div>

        {/* Price */}
        <div className="mb-4 p-4 bg-blue-50 rounded-lg border-2 border-blue-200">
          <div className="flex justify-between items-center">
            <span className="text-sm font-semibold text-gray-700">Total Paid:</span>
            <span className="text-2xl font-bold text-brand-teal">${booking.finalTotal.toFixed(2)}</span>
          </div>
          <div className="text-xs text-gray-600 mt-2 space-y-1">
            <div className="flex justify-between">
              <span>{booking.numberOfDays} nights × ${booking.pricePerDay}</span>
              <span>${booking.totalPrice.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>Service fee</span>
              <span>${booking.serviceFee.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Status Messages */}
        {booking.status === 'pending' && (
          <div className="mb-4 p-4 bg-yellow-50 rounded-lg border-2 border-yellow-200">
            <p className="text-yellow-800 font-semibold text-sm">⏳ Waiting for host to approve your booking request</p>
          </div>
        )}

        {isUpcoming && (
          <div className="mb-4 p-4 bg-green-50 rounded-lg border-2 border-green-200">
            <p className="text-green-800 font-semibold text-sm">
              ✓ Your trip starts in {Math.ceil((new Date(booking.startDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))} days!
            </p>
          </div>
        )}

        {booking.status === 'declined' && (
          <div className="mb-4 p-4 bg-red-50 rounded-lg border-2 border-red-200">
            <p className="text-red-800 font-semibold text-sm">✕ This booking was declined by the host</p>
          </div>
        )}

        {/* Actions */}
        <div className="space-y-3">
          {canReview && (
            <Link
              to={`/review/${booking._id}`}
              className="block w-full px-6 py-3 bg-brand-rust text-white rounded-lg hover:bg-opacity-90 transition font-bold text-center"
            >
              ⭐ Write a Review
            </Link>
          )}

          {canCancel && !showCancelForm && (
            <button
              onClick={() => setShowCancelForm(true)}
              className="w-full px-6 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition font-semibold"
            >
              Cancel Booking
            </button>
          )}

          {showCancelForm && (
            <div className="p-4 bg-red-50 rounded-lg border-2 border-red-200 space-y-3">
              <p className="text-sm font-semibold text-red-800">Please provide a reason for cancellation:</p>
              <textarea
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="w-full px-3 py-2 border border-red-300 rounded-lg focus:ring-2 focus:ring-red-500 text-sm"
                rows={3}
                placeholder="Tell us why you're cancelling..."
              />
              <div className="flex gap-2">
                <button
                  onClick={handleCancel}
                  disabled={loading}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition font-semibold text-sm disabled:opacity-50"
                >
                  {loading ? 'Cancelling...' : 'Confirm Cancellation'}
                </button>
                <button
                  onClick={() => setShowCancelForm(false)}
                  className="flex-1 px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition font-semibold text-sm"
                >
                  Keep Booking
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default GuestBookingCard;
