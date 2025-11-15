import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

interface HostStats {
  totalBookings: number;
  pendingBookings: number;
  totalEarnings: number;
  totalVehicles: number;
  approvedVehicles: number;
}

interface Booking {
  _id: string;
  vehicleId: {
    title: string;
    images: string[];
    price: number;
  };
  renterId: {
    name: string;
    email: string;
  };
  startDate: string;
  endDate: string;
  status: string;
  adminApprovalStatus?: string;
  totalPrice: number;
}

interface Vehicle {
  _id: string;
  title: string;
  type: string;
  price: number;
  images: string[];
  approvalStatus: string;
  isActive: boolean;
}

const HostDashboard: React.FC = () => {
  const { getIdToken } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState<HostStats | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'bookings' | 'vehicles'>('overview');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const apiUrl = import.meta.env.VITE_API_URL;
      const token = await getIdToken();

      const [statsRes, bookingsRes, vehiclesRes] = await Promise.all([
        fetch(`${apiUrl}/host/stats`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${apiUrl}/host/bookings`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${apiUrl}/host/my-vehicles`, { headers: { Authorization: `Bearer ${token}` } })
      ]);

      const statsData = await statsRes.json();
      const bookingsData = await bookingsRes.json();
      const vehiclesData = await vehiclesRes.json();

      setStats(statsData);
      setBookings(bookingsData.bookings || []);
      setVehicles(vehiclesData.vehicles || []);
      setLoading(false);
    } catch (err) {
      console.error('Error:', err);
      setLoading(false);
    }
  };

  const approveBooking = async (id: string) => {
    try {
      const apiUrl = import.meta.env.VITE_API_URL;
      const token = await getIdToken();
      await fetch(`${apiUrl}/host/bookings/${id}/approve`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      alert('Booking approved!');
      fetchData();
    } catch (err) {
      alert('Failed to approve');
    }
  };

  const declineBooking = async (id: string) => {
    const reason = prompt('Reason:') || 'Not available';
    try {
      const apiUrl = import.meta.env.VITE_API_URL;
      const token = await getIdToken();
      await fetch(`${apiUrl}/host/bookings/${id}/decline`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ reason })
      });
      alert('Declined');
      fetchData();
    } catch (err) {
      alert('Failed');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brand-sand">
        <div className="text-6xl mb-4 animate-bounce">🏠</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-sand">
      <div className="container mx-auto px-4 py-10">
        <div className="mb-8 flex justify-between items-center">
          <h1 className="text-4xl font-bold">Host Dashboard</h1>
          <button
            onClick={() => navigate('/host/add-vehicle')}
            className="px-8 py-4 bg-brand-teal text-white rounded-xl font-bold hover:bg-brand-rust"
          >
            + Add Vehicle
          </button>
        </div>

        {stats && (
          <div className="grid grid-cols-4 gap-6 mb-8">
            <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-2xl p-6 text-white">
              <p className="text-sm mb-1">Total Earnings</p>
              <p className="text-3xl font-bold">AED {stats.totalEarnings.toLocaleString()}</p>
            </div>
            <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl p-6 text-white">
              <p className="text-sm mb-1">Total Bookings</p>
              <p className="text-3xl font-bold">{stats.totalBookings}</p>
            </div>
            <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-2xl p-6 text-white">
              <p className="text-sm mb-1">Pending</p>
              <p className="text-3xl font-bold">{stats.pendingBookings}</p>
            </div>
            <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl p-6 text-white">
              <p className="text-sm mb-1">My Vehicles</p>
              <p className="text-3xl font-bold">{stats.totalVehicles}</p>
            </div>
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-lg">
          <div className="flex border-b">
            {['overview', 'bookings', 'vehicles'].map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab as any)}
                className={`flex-1 px-6 py-4 font-bold ${
                  activeTab === tab ? 'bg-brand-teal text-white' : 'text-gray-600'
                }`}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>

          <div className="p-6">
            {activeTab === 'bookings' && (
              <div className="space-y-4">
                {bookings.length === 0 ? (
                  <div className="text-center py-12 text-gray-500">
                    <p className="text-xl mb-2">🏕️</p>
                    <p className="text-lg font-semibold">No bookings awaiting your approval</p>
                    <p className="text-sm mt-2">New bookings will appear here after admin approval</p>
                  </div>
                ) : (
                  bookings.map(booking => (
                    <div key={booking._id} className="border p-4 rounded-xl bg-white shadow-sm">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <h3 className="font-bold text-lg">{booking.vehicleId.title}</h3>
                            {booking.adminApprovalStatus === 'approved' && (
                              <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full">
                                ✓ Admin Approved
                              </span>
                            )}
                          </div>
                          <p className="text-gray-700">
                            <span className="font-semibold">Guest:</span> {booking.renterId.name}
                          </p>
                          <p className="text-gray-600 text-sm mt-1">
                            <span className="font-semibold">Dates:</span> {new Date(booking.startDate).toLocaleDateString()} - {new Date(booking.endDate).toLocaleDateString()}
                          </p>
                          <p className="text-sm text-gray-500 mt-2">
                            Status: <span className="capitalize font-semibold">{booking.status}</span>
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-2xl text-brand-teal mb-2">
                            AED {booking.totalPrice}
                          </p>
                          {booking.status === 'pending' && (
                            <div className="flex flex-col gap-2 mt-3">
                              <button
                                onClick={() => approveBooking(booking._id)}
                                className="px-6 py-2 bg-green-500 text-white rounded-lg font-bold hover:bg-green-600 transition"
                              >
                                ✓ Approve
                              </button>
                              <button
                                onClick={() => declineBooking(booking._id)}
                                className="px-6 py-2 bg-red-500 text-white rounded-lg font-bold hover:bg-red-600 transition"
                              >
                                ✗ Decline
                              </button>
                            </div>
                          )}
                          {booking.status === 'approved' && (
                            <span className="inline-block px-4 py-2 bg-green-100 text-green-700 rounded-lg font-semibold">
                              ✓ Confirmed
                            </span>
                          )}
                          {booking.status === 'declined' && (
                            <span className="inline-block px-4 py-2 bg-red-100 text-red-700 rounded-lg font-semibold">
                              ✗ Declined
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === 'vehicles' && (
              <div className="space-y-4">
                {vehicles.map(vehicle => (
                  <div key={vehicle._id} className="border p-4 rounded-xl flex gap-4">
                    <img src={vehicle.images[0]} className="w-32 h-24 object-cover rounded" />
                    <div className="flex-1">
                      <h3 className="font-bold text-xl">{vehicle.title}</h3>
                      <p>AED {vehicle.price}/night</p>
                      <span className={`px-3 py-1 rounded text-sm ${
                        vehicle.approvalStatus === 'approved' ? 'bg-green-100' : 'bg-yellow-100'
                      }`}>
                        {vehicle.approvalStatus}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default HostDashboard;
