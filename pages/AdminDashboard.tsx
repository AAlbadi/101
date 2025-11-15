import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import Icon from '../components/Icon';
import { ICONS } from '../constants';

interface AdminStats {
  totalBookings: number;
  pendingBookings: number;
  totalRevenue: number;
  totalPlatformFees: number;
  totalVehicles: number;
  pendingVehicles: number;
}

interface Booking {
  _id: string;
  vehicleId: {
    title: string;
    type: string;
    images: string[];
    price: number;
  };
  renterId: {
    name: string;
    email: string;
  };
  hostId: {
    name: string;
    email: string;
  };
  startDate: string;
  endDate: string;
  status: string;
  paymentStatus: string;
  finalTotal: number;
  createdAt: string;
}

interface Vehicle {
  _id: string;
  title: string;
  type: string;
  price: number;
  images: string[];
  hostId: {
    name: string;
    email: string;
  };
  approvalStatus: string;
  createdAt: string;
}

const AdminDashboard: React.FC = () => {
  const { getIdToken, currentUser } = useAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [pendingVehicles, setPendingVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'bookings' | 'vehicles'>('overview');
  const [error, setError] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const apiUrl = import.meta.env.VITE_API_URL;
      const token = await getIdToken();

      // Fetch stats
      const statsResponse = await fetch(`${apiUrl}/admin/stats`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!statsResponse.ok) {
        throw new Error(`Failed to fetch stats: ${statsResponse.statusText}`);
      }
      const statsData = await statsResponse.json();
      setStats(statsData);

      // Fetch bookings
      const bookingsResponse = await fetch(`${apiUrl}/admin/bookings?limit=50`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!bookingsResponse.ok) {
        throw new Error(`Failed to fetch bookings: ${bookingsResponse.statusText}`);
      }
      const bookingsData = await bookingsResponse.json();
      setBookings(bookingsData.bookings || []);

      // Fetch pending vehicles
      const vehiclesResponse = await fetch(`${apiUrl}/admin/vehicles/pending`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!vehiclesResponse.ok) {
        throw new Error(`Failed to fetch pending vehicles: ${vehiclesResponse.statusText}`);
      }
      const vehiclesData = await vehiclesResponse.json();
      setPendingVehicles(vehiclesData.vehicles || []);

      setLoading(false);
    } catch (err: any) {
      console.error('Error fetching admin data:', err);
      setError(err.message || 'Failed to load admin data');
      setLoading(false);
    }
  };

  const approveVehicle = async (vehicleId: string) => {
    try {
      const apiUrl = import.meta.env.VITE_API_URL;
      const token = await getIdToken();

      await fetch(`${apiUrl}/admin/vehicles/${vehicleId}/approve`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });

      alert('Vehicle approved successfully!');
      fetchData(); // Refresh data
    } catch (err) {
      alert('Failed to approve vehicle');
    }
  };

  const rejectVehicle = async (vehicleId: string) => {
    const reason = prompt('Reason for rejection:');
    if (!reason) return;

    try {
      const apiUrl = import.meta.env.VITE_API_URL;
      const token = await getIdToken();

      await fetch(`${apiUrl}/admin/vehicles/${vehicleId}/reject`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ reason })
      });

      alert('Vehicle rejected');
      fetchData();
    } catch (err) {
      alert('Failed to reject vehicle');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brand-sand">
        <div className="text-center">
          <div className="text-6xl mb-4 animate-bounce">📊</div>
          <h2 className="text-2xl font-bold text-gray-800">Loading admin dashboard...</h2>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-brand-sand">
        <div className="text-center">
          <div className="text-6xl mb-4">⚠️</div>
          <h2 className="text-2xl font-bold text-red-600">Access Denied</h2>
          <p className="text-gray-600 mt-2">Admin privileges required</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-sand">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-brand-charcoal mb-2">Admin Dashboard</h1>
          <p className="text-gray-600">Welcome back, {currentUser?.displayName || 'Admin'}</p>
        </div>

        {/* Stats Grid */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl p-6 text-white shadow-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-100 text-sm font-semibold mb-1">Total Revenue</p>
                  <p className="text-3xl font-bold">AED {stats.totalRevenue.toLocaleString()}</p>
                </div>
                <div className="text-5xl opacity-20">💰</div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-2xl p-6 text-white shadow-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-green-100 text-sm font-semibold mb-1">Platform Fees</p>
                  <p className="text-3xl font-bold">AED {stats.totalPlatformFees.toLocaleString()}</p>
                </div>
                <div className="text-5xl opacity-20">📈</div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl p-6 text-white shadow-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-purple-100 text-sm font-semibold mb-1">Total Bookings</p>
                  <p className="text-3xl font-bold">{stats.totalBookings}</p>
                </div>
                <div className="text-5xl opacity-20">📋</div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-2xl p-6 text-white shadow-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-orange-100 text-sm font-semibold mb-1">Pending Bookings</p>
                  <p className="text-3xl font-bold">{stats.pendingBookings}</p>
                </div>
                <div className="text-5xl opacity-20">⏳</div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-teal-500 to-teal-600 rounded-2xl p-6 text-white shadow-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-teal-100 text-sm font-semibold mb-1">Total Vehicles</p>
                  <p className="text-3xl font-bold">{stats.totalVehicles}</p>
                </div>
                <div className="text-5xl opacity-20">🚐</div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-red-500 to-red-600 rounded-2xl p-6 text-white shadow-lg">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-red-100 text-sm font-semibold mb-1">Pending Approvals</p>
                  <p className="text-3xl font-bold">{stats.pendingVehicles}</p>
                </div>
                <div className="text-5xl opacity-20">⚠️</div>
              </div>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          <div className="flex border-b border-gray-200">
            <button
              onClick={() => setActiveTab('overview')}
              className={`flex-1 px-6 py-4 font-bold text-lg transition ${
                activeTab === 'overview'
                  ? 'bg-brand-teal text-white'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              📊 Overview
            </button>
            <button
              onClick={() => setActiveTab('bookings')}
              className={`flex-1 px-6 py-4 font-bold text-lg transition ${
                activeTab === 'bookings'
                  ? 'bg-brand-teal text-white'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              📋 All Bookings ({bookings.length})
            </button>
            <button
              onClick={() => setActiveTab('vehicles')}
              className={`flex-1 px-6 py-4 font-bold text-lg transition ${
                activeTab === 'vehicles'
                  ? 'bg-brand-teal text-white'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              🚐 Pending Vehicles ({pendingVehicles.length})
            </button>
          </div>

          <div className="p-6">
            {/* Overview Tab */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold text-brand-charcoal">Recent Activity</h2>
                <div className="grid gap-4">
                  {bookings.slice(0, 5).map(booking => (
                    <div key={booking._id} className="bg-gray-50 rounded-xl p-4 hover:shadow-md transition">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <img
                            src={booking.vehicleId.images[0]}
                            alt={booking.vehicleId.title}
                            className="w-20 h-20 rounded-lg object-cover"
                          />
                          <div>
                            <h3 className="font-bold text-gray-800">{booking.vehicleId.title}</h3>
                            <p className="text-sm text-gray-600">
                              Renter: {booking.renterId.name}
                            </p>
                            <p className="text-sm text-gray-600">
                              Host: {booking.hostId.name}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-lg text-brand-rust">
                            AED {booking.finalTotal.toLocaleString()}
                          </p>
                          <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${
                            booking.status === 'approved' ? 'bg-green-100 text-green-800' :
                            booking.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {booking.status}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* All Bookings Tab */}
            {activeTab === 'bookings' && (
              <div>
                <h2 className="text-2xl font-bold text-brand-charcoal mb-4">All Bookings</h2>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-100">
                      <tr>
                        <th className="px-4 py-3 text-left font-bold text-gray-700">Vehicle</th>
                        <th className="px-4 py-3 text-left font-bold text-gray-700">Renter</th>
                        <th className="px-4 py-3 text-left font-bold text-gray-700">Host</th>
                        <th className="px-4 py-3 text-left font-bold text-gray-700">Dates</th>
                        <th className="px-4 py-3 text-left font-bold text-gray-700">Amount</th>
                        <th className="px-4 py-3 text-left font-bold text-gray-700">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bookings.map(booking => (
                        <tr key={booking._id} className="border-b border-gray-200 hover:bg-gray-50">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <img src={booking.vehicleId.images[0]} className="w-12 h-12 rounded object-cover" />
                              <span className="font-semibold">{booking.vehicleId.title}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3">{booking.renterId.name}</td>
                          <td className="px-4 py-3">{booking.hostId.name}</td>
                          <td className="px-4 py-3 text-sm">
                            {new Date(booking.startDate).toLocaleDateString()} -
                            {new Date(booking.endDate).toLocaleDateString()}
                          </td>
                          <td className="px-4 py-3 font-bold">AED {booking.finalTotal.toLocaleString()}</td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-1 rounded-full text-xs font-bold ${
                              booking.status === 'approved' ? 'bg-green-100 text-green-800' :
                              booking.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {booking.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Pending Vehicles Tab */}
            {activeTab === 'vehicles' && (
              <div>
                <h2 className="text-2xl font-bold text-brand-charcoal mb-4">
                  Pending Vehicle Approvals
                </h2>
                {pendingVehicles.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="text-6xl mb-4">✅</div>
                    <p className="text-gray-600">No pending vehicle approvals</p>
                  </div>
                ) : (
                  <div className="grid gap-6">
                    {pendingVehicles.map(vehicle => (
                      <div key={vehicle._id} className="bg-white border-2 border-gray-200 rounded-xl overflow-hidden hover:shadow-lg transition">
                        <div className="flex gap-4 p-4">
                          <img
                            src={vehicle.images[0]}
                            alt={vehicle.title}
                            className="w-48 h-32 object-cover rounded-lg"
                          />
                          <div className="flex-1">
                            <h3 className="text-xl font-bold text-gray-800 mb-2">{vehicle.title}</h3>
                            <p className="text-gray-600 mb-2">{vehicle.type}</p>
                            <p className="text-sm text-gray-600">
                              Host: <span className="font-semibold">{vehicle.hostId.name}</span> ({vehicle.hostId.email})
                            </p>
                            <p className="text-lg font-bold text-brand-rust mt-2">
                              AED {vehicle.price}/night
                            </p>
                          </div>
                          <div className="flex flex-col gap-2">
                            <button
                              onClick={() => approveVehicle(vehicle._id)}
                              className="px-6 py-3 bg-green-500 text-white rounded-xl font-bold hover:bg-green-600 transition"
                            >
                              ✓ Approve
                            </button>
                            <button
                              onClick={() => rejectVehicle(vehicle._id)}
                              className="px-6 py-3 bg-red-500 text-white rounded-xl font-bold hover:bg-red-600 transition"
                            >
                              ✗ Reject
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
