import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import AdminAddVehicleForm from '../components/AdminAddVehicleForm';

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
  adminApprovalStatus?: string;
  finalTotal: number;
  numberOfDays: number;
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

interface HostRequest {
  _id: string;
  name: string;
  email: string;
  hostProfile: {
    status: string;
    bio: string;
    phone: string;
    requestedAt: string;
    address: {
      street: string;
      city: string;
      state: string;
      zipCode: string;
      country: string;
    };
  };
}

interface User {
  _id: string;
  name: string;
  email: string;
}

const AdminDashboardEnhanced: React.FC = () => {
  const { getIdToken, currentUser } = useAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [pendingBookings, setPendingBookings] = useState<Booking[]>([]);
  const [pendingVehicles, setPendingVehicles] = useState<Vehicle[]>([]);
  const [allVehicles, setAllVehicles] = useState<Vehicle[]>([]);
  const [pendingHosts, setPendingHosts] = useState<HostRequest[]>([]);
  const [hosts, setHosts] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'bookings' | 'pending-bookings' | 'vehicles' | 'all-vehicles' | 'hosts' | 'add-vehicle'>('overview');
  const [error, setError] = useState('');

  // Export to Excel (CSV format)
  const exportToExcel = (data: any[], filename: string, headers: string[]) => {
    // Convert data to CSV
    const csvContent = [
      headers.join(','),
      ...data.map(row => headers.map(header => {
        const value = row[header] !== undefined ? String(row[header]) : '';
        // Escape commas and quotes
        return `"${value.replace(/"/g, '""')}"`;
      }).join(','))
    ].join('\n');

    // Create blob and download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${filename}_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  const exportBookings = () => {
    const data = bookings.map(b => ({
      'Booking ID': b._id,
      'Vehicle': b.vehicleId?.title || 'N/A',
      'Renter Name': b.renterId?.name || 'N/A',
      'Renter Email': b.renterId?.email || 'N/A',
      'Host Name': b.hostId?.name || 'N/A',
      'Host Email': b.hostId?.email || 'N/A',
      'Check-in': new Date(b.startDate).toLocaleDateString(),
      'Check-out': new Date(b.endDate).toLocaleDateString(),
      'Days': b.numberOfDays,
      'Total (AED)': b.finalTotal,
      'Status': b.status,
      'Payment Status': b.paymentStatus,
      'Admin Approval': b.adminApprovalStatus || 'N/A',
      'Created': new Date(b.createdAt).toLocaleDateString(),
    }));
    exportToExcel(data, 'droobee_bookings', Object.keys(data[0] || {}));
  };

  const exportVehicles = () => {
    const data = pendingVehicles.map(v => ({
      'Vehicle ID': v._id,
      'Title': v.title,
      'Type': v.type,
      'Price (AED)': v.price,
      'Host Name': v.hostId?.name || 'N/A',
      'Host Email': v.hostId?.email || 'N/A',
      'Status': v.approvalStatus,
      'Created': new Date(v.createdAt).toLocaleDateString(),
    }));
    exportToExcel(data, 'droobee_vehicles', Object.keys(data[0] || {}));
  };

  const exportHosts = () => {
    const data = pendingHosts.map(h => ({
      'Host ID': h._id,
      'Name': h.name,
      'Email': h.email,
      'Phone': h.hostProfile?.phone || 'N/A',
      'City': h.hostProfile?.address?.city || 'N/A',
      'State': h.hostProfile?.address?.state || 'N/A',
      'Country': h.hostProfile?.address?.country || 'N/A',
      'Status': h.hostProfile?.status || 'N/A',
      'Requested': new Date(h.hostProfile?.requestedAt).toLocaleDateString(),
      'Bio': h.hostProfile?.bio || 'N/A',
    }));
    exportToExcel(data, 'droobee_hosts', Object.keys(data[0] || {}));
  };

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const apiUrl = import.meta.env.VITE_API_URL;
      const token = await getIdToken();

      // Fetch stats
      const statsResponse = await fetch(`${apiUrl}/api/admin/stats`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (statsResponse.ok) {
        const statsData = await statsResponse.json();
        setStats(statsData);
      }

      // Fetch all bookings
      const bookingsResponse = await fetch(`${apiUrl}/api/admin/bookings?limit=50`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (bookingsResponse.ok) {
        const bookingsData = await bookingsResponse.json();
        setBookings(bookingsData.bookings || []);
      }

      // Fetch pending admin bookings
      const pendingBookingsResponse = await fetch(`${apiUrl}/api/admin/bookings/pending-admin`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (pendingBookingsResponse.ok) {
        const pendingBookingsData = await pendingBookingsResponse.json();
        setPendingBookings(pendingBookingsData.bookings || []);
      }

      // Fetch pending vehicles
      const vehiclesResponse = await fetch(`${apiUrl}/api/admin/vehicles/pending`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (vehiclesResponse.ok) {
        const vehiclesData = await vehiclesResponse.json();
        setPendingVehicles(vehiclesData.vehicles || []);
      }

      // Fetch all vehicles
      const allVehiclesResponse = await fetch(`${apiUrl}/api/admin/vehicles/all`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (allVehiclesResponse.ok) {
        const allVehiclesData = await allVehiclesResponse.json();
        setAllVehicles(allVehiclesData.vehicles || []);
      }

      // Fetch pending host requests
      const pendingHostsResponse = await fetch(`${apiUrl}/api/admin/hosts/pending`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (pendingHostsResponse.ok) {
        const hostsData = await pendingHostsResponse.json();
        setPendingHosts(hostsData.hosts || []);
      }

      // Fetch all hosts
      const allHostsResponse = await fetch(`${apiUrl}/api/admin/hosts/all`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (allHostsResponse.ok) {
        const allHostsData = await allHostsResponse.json();
        setHosts(allHostsData.hosts || []);
      }

      setLoading(false);
    } catch (err: any) {
      console.error('Error fetching admin data:', err);
      setError(err.message || 'Failed to load admin data');
      setLoading(false);
    }
  };

  const approveBooking = async (bookingId: string) => {
    if (!confirm('Approve this booking? The host will be notified.')) return;

    try {
      const apiUrl = import.meta.env.VITE_API_URL;
      const token = await getIdToken();

      const response = await fetch(`${apiUrl}/api/admin/bookings/${bookingId}/approve`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.ok) {
        alert('✅ Booking approved! Guest and host have been notified.');
        fetchData();
      } else {
        const data = await response.json();
        alert(`Failed: ${data.error}`);
      }
    } catch (err) {
      alert('Failed to approve booking');
    }
  };

  const rejectBooking = async (bookingId: string) => {
    const reason = prompt('Reason for rejection:');
    if (!reason) return;

    try {
      const apiUrl = import.meta.env.VITE_API_URL;
      const token = await getIdToken();

      const response = await fetch(`${apiUrl}/api/admin/bookings/${bookingId}/reject`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ reason })
      });

      if (response.ok) {
        alert('❌ Booking rejected and refund processed.');
        fetchData();
      } else {
        const data = await response.json();
        alert(`Failed: ${data.error}`);
      }
    } catch (err) {
      alert('Failed to reject booking');
    }
  };

  const approveHost = async (userId: string) => {
    if (!confirm('Approve this host application?')) return;

    try {
      const apiUrl = import.meta.env.VITE_API_URL;
      const token = await getIdToken();

      const response = await fetch(`${apiUrl}/api/admin/hosts/${userId}/approve`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.ok) {
        alert('✅ Host approved! They can now list vehicles.');
        fetchData();
      } else {
        const data = await response.json();
        alert(`Failed: ${data.error}`);
      }
    } catch (err) {
      alert('Failed to approve host');
    }
  };

  const rejectHost = async (userId: string) => {
    const reason = prompt('Reason for rejection:');
    if (!reason) return;

    try {
      const apiUrl = import.meta.env.VITE_API_URL;
      const token = await getIdToken();

      const response = await fetch(`${apiUrl}/api/admin/hosts/${userId}/reject`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ reason })
      });

      if (response.ok) {
        alert('❌ Host application rejected.');
        fetchData();
      } else {
        const data = await response.json();
        alert(`Failed: ${data.error}`);
      }
    } catch (err) {
      alert('Failed to reject host');
    }
  };

  const approveVehicle = async (vehicleId: string) => {
    try {
      const apiUrl = import.meta.env.VITE_API_URL;
      const token = await getIdToken();

      await fetch(`${apiUrl}/api/admin/vehicles/${vehicleId}/approve`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });

      alert('✅ Vehicle approved!');
      fetchData();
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

      await fetch(`${apiUrl}/api/admin/vehicles/${vehicleId}/reject`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ reason })
      });

      alert('❌ Vehicle rejected');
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
          <h1 className="text-4xl font-bold text-brand-brown-dark mb-2">🔐 Admin Dashboard</h1>
          <p className="text-brand-brown-medium">Welcome back, {currentUser?.displayName || 'Admin'}</p>
        </div>

        {/* Stats Grid */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            {/* Total Revenue */}
            <div className="bg-white rounded-2xl p-6 shadow-lg border border-brand-brown-light hover:shadow-xl transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-brand-brown-medium text-sm font-semibold mb-1">Total Revenue</p>
                  <p className="text-3xl font-bold text-brand-brown-dark">AED {stats.totalRevenue.toLocaleString()}</p>
                </div>
                <div className="text-5xl text-brand-accent-teal opacity-50">💰</div>
              </div>
            </div>

            {/* Platform Fees */}
            <div className="bg-white rounded-2xl p-6 shadow-lg border border-brand-brown-light hover:shadow-xl transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-brand-brown-medium text-sm font-semibold mb-1">Platform Fees</p>
                  <p className="text-3xl font-bold text-brand-brown-dark">AED {stats.totalPlatformFees.toLocaleString()}</p>
                </div>
                <div className="text-5xl text-brand-accent-teal opacity-50">📈</div>
              </div>
            </div>

            {/* Total Bookings */}
            <div className="bg-white rounded-2xl p-6 shadow-lg border border-brand-brown-light hover:shadow-xl transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-brand-brown-medium text-sm font-semibold mb-1">Total Bookings</p>
                  <p className="text-3xl font-bold text-brand-brown-dark">{stats.totalBookings}</p>
                </div>
                <div className="text-5xl text-brand-accent-teal opacity-50">📋</div>
              </div>
            </div>

            {/* Pending Approvals */}
            <div className="bg-brand-accent-orange text-white rounded-2xl p-6 shadow-lg cursor-pointer hover:shadow-xl transition-shadow" onClick={() => setActiveTab('pending-bookings')}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold mb-1">🔔 Pending Approvals</p>
                  <p className="text-3xl font-bold">{pendingBookings.length}</p>
                  <p className="text-xs mt-1">Click to review</p>
                </div>
                <div className="text-5xl opacity-50">⏳</div>
              </div>
            </div>

            {/* Host Requests */}
            <div className="bg-brand-accent-orange text-white rounded-2xl p-6 shadow-lg cursor-pointer hover:shadow-xl transition-shadow" onClick={() => setActiveTab('hosts')}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold mb-1">👥 Host Requests</p>
                  <p className="text-3xl font-bold">{pendingHosts.length}</p>
                  <p className="text-xs mt-1">Click to review</p>
                </div>
                <div className="text-5xl opacity-50">👤</div>
              </div>
            </div>

            {/* Total Vehicles */}
            <div className="bg-white rounded-2xl p-6 shadow-lg border border-brand-brown-light hover:shadow-xl transition-shadow">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-brand-brown-medium text-sm font-semibold mb-1">Total Vehicles</p>
                  <p className="text-3xl font-bold text-brand-brown-dark">{stats.totalVehicles}</p>
                </div>
                <div className="text-5xl text-brand-accent-teal opacity-50">🚐</div>
              </div>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          <div className="flex border-b border-brand-brown-light overflow-x-auto">
            <button
              onClick={() => setActiveTab('overview')}
              className={`px-6 py-4 font-bold text-sm whitespace-nowrap transition ${
                activeTab === 'overview'
                  ? 'bg-brand-brown-medium text-white'
                  : 'text-brand-brown-dark hover:bg-brand-sand'
              }`}
            >
              📊 Overview
            </button>
            <button
              onClick={() => setActiveTab('pending-bookings')}
              className={`px-6 py-4 font-bold text-sm whitespace-nowrap transition relative ${
                activeTab === 'pending-bookings'
                  ? 'bg-brand-brown-medium text-white'
                  : 'text-brand-brown-dark hover:bg-brand-sand'
              }`}
            >
              ⏳ Booking Approvals ({pendingBookings.length})
              {pendingBookings.length > 0 && (
                <span className="absolute top-2 right-2 w-2 h-2 bg-brand-accent-orange rounded-full animate-pulse"></span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('hosts')}
              className={`px-6 py-4 font-bold text-sm whitespace-nowrap transition relative ${
                activeTab === 'hosts'
                  ? 'bg-brand-brown-medium text-white'
                  : 'text-brand-brown-dark hover:bg-brand-sand'
              }`}
            >
              👥 Host Requests ({pendingHosts.length})
              {pendingHosts.length > 0 && (
                <span className="absolute top-2 right-2 w-2 h-2 bg-brand-accent-orange rounded-full animate-pulse"></span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('vehicles')}
              className={`px-6 py-4 font-bold text-sm whitespace-nowrap transition ${
                activeTab === 'vehicles'
                  ? 'bg-brand-brown-medium text-white'
                  : 'text-brand-brown-dark hover:bg-brand-sand'
              }`}
            >
              🚐 Vehicle Approvals ({pendingVehicles.length})
            </button>
            <button
              onClick={() => setActiveTab('all-vehicles')}
              className={`px-6 py-4 font-bold text-sm whitespace-nowrap transition ${
                activeTab === 'all-vehicles'
                  ? 'bg-brand-brown-medium text-white'
                  : 'text-brand-brown-dark hover:bg-brand-sand'
              }`}
            >
              📋 All Vehicles ({allVehicles.length})
            </button>
            <button
              onClick={() => setActiveTab('bookings')}
              className={`px-6 py-4 font-bold text-sm whitespace-nowrap transition ${
                activeTab === 'bookings'
                  ? 'bg-brand-brown-medium text-white'
                  : 'text-brand-brown-dark hover:bg-brand-sand'
              }`}
            >
              📋 All Bookings ({bookings.length})
            </button>
            <button
              onClick={() => setActiveTab('add-vehicle')}
              className={`px-6 py-4 font-bold text-sm whitespace-nowrap transition ${
                activeTab === 'add-vehicle'
                  ? 'bg-brand-brown-medium text-white'
                  : 'text-brand-brown-dark hover:bg-brand-sand'
              }`}
            >
              ➕ Add Vehicle
            </button>
          </div>

          <div className="p-6">
            {/* Add Vehicle Tab */}
            {activeTab === 'add-vehicle' && (
              <AdminAddVehicleForm hosts={hosts} onSuccess={() => {
                fetchData();
                setActiveTab('overview');
              }} />
            )}

            {/* Pending Bookings Tab */}
            {activeTab === 'pending-bookings' && (
              <div>
                <h2 className="text-2xl font-bold text-brand-brown-dark mb-4 flex items-center gap-2">
                  <span>⏳</span> Pending Booking Approvals
                </h2>
                <p className="text-brand-brown-medium mb-6">Review and approve bookings before they're sent to hosts.</p>

                {pendingBookings.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="text-6xl mb-4">✅</div>
                    <p className="text-xl font-semibold text-brand-brown-dark">All caught up!</p>
                    <p className="text-brand-brown-medium">No pending booking approvals</p>
                  </div>
                ) : (
                  <div className="grid gap-6">
                    {pendingBookings.map(booking => (
                      <div key={booking._id} className="bg-white border-2 border-brand-accent-orange rounded-xl overflow-hidden hover:shadow-lg transition">
                        <div className="p-6">
                          <div className="flex gap-6">
                            <img
                              src={booking.vehicleId.images[0]}
                              alt={booking.vehicleId.title}
                              className="w-48 h-32 object-cover rounded-lg shadow-md"
                            />
                            <div className="flex-1">
                              <div className="flex items-start justify-between mb-3">
                                <div>
                                  <h3 className="text-2xl font-bold text-brand-brown-dark">{booking.vehicleId.title}</h3>
                                  <p className="text-brand-brown-medium">{booking.vehicleId.type}</p>
                                </div>
                                <div className="text-right">
                                  <p className="text-3xl font-bold text-brand-accent-orange">AED {booking.finalTotal.toLocaleString()}</p>
                                  <span className="inline-block px-3 py-1 bg-green-100 text-green-800 rounded-full text-xs font-bold mt-1">
                                    💳 {booking.paymentStatus.toUpperCase()}
                                  </span>
                                </div>
                              </div>

                              <div className="grid grid-cols-2 gap-4 mb-4">
                                <div className="bg-brand-sand rounded-lg p-3">
                                  <p className="text-xs text-brand-brown-medium mb-1">GUEST</p>
                                  <p className="font-bold text-brand-brown-dark">{booking.renterId.name}</p>
                                  <p className="text-sm text-brand-brown-medium">{booking.renterId.email}</p>
                                </div>
                                <div className="bg-brand-sand rounded-lg p-3">
                                  <p className="text-xs text-brand-brown-medium mb-1">HOST</p>
                                  <p className="font-bold text-brand-brown-dark">{booking.hostId.name}</p>
                                  <p className="text-sm text-brand-brown-medium">{booking.hostId.email}</p>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 text-sm text-brand-brown-dark mb-4">
                                <span className="font-semibold">📅 {new Date(booking.startDate).toLocaleDateString()}</span>
                                <span>→</span>
                                <span className="font-semibold">{new Date(booking.endDate).toLocaleDateString()}</span>
                                <span className="ml-2 px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-bold">
                                  {booking.numberOfDays} days
                                </span>
                              </div>

                              <div className="flex gap-3">
                                <button
                                  onClick={() => approveBooking(booking._id)}
                                  className="flex-1 px-6 py-3 bg-brand-success text-white rounded-xl font-bold hover:bg-opacity-90 transition shadow-md hover:shadow-lg"
                                >
                                  ✓ Approve & Notify Host
                                </button>
                                <button
                                  onClick={() => rejectBooking(booking._id)}
                                  className="flex-1 px-6 py-3 bg-brand-error text-white rounded-xl font-bold hover:bg-opacity-90 transition shadow-md hover:shadow-lg"
                                >
                                  ✗ Reject & Refund
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Pending Hosts Tab */}
            {activeTab === 'hosts' && (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h2 className="text-3xl font-black text-[#4a3626] flex items-center gap-2">
                      <span>👥</span> Pending Host Applications ({pendingHosts.length})
                    </h2>
                    <p className="text-[#8b6f47] mt-2 font-medium">Review and approve users who want to become hosts.</p>
                  </div>
                  <button
                    onClick={exportHosts}
                    disabled={pendingHosts.length === 0}
                    className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-[#8b6f47] to-[#6b5742] text-white rounded-xl font-black hover:shadow-depth-xl transition-all duration-300 disabled:opacity-50"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    Download Excel
                  </button>
                </div>

                {pendingHosts.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="text-6xl mb-4">✅</div>
                    <p className="text-xl font-semibold text-brand-brown-dark">All caught up!</p>
                    <p className="text-brand-brown-medium">No pending host applications</p>
                  </div>
                ) : (
                  <div className="grid gap-6">
                    {pendingHosts.map(host => (
                      <div key={host._id} className="bg-white border-2 border-brand-accent-orange rounded-xl overflow-hidden hover:shadow-lg transition">
                        <div className="p-6">
                          <div className="flex items-start justify-between mb-4">
                            <div>
                              <h3 className="text-2xl font-bold text-brand-brown-dark">{host.name}</h3>
                              <p className="text-brand-brown-medium">{host.email}</p>
                              <p className="text-sm text-brand-brown-medium mt-1">
                                Applied: {new Date(host.hostProfile.requestedAt).toLocaleDateString()}
                              </p>
                            </div>
                            <span className="px-4 py-2 bg-yellow-100 text-yellow-800 rounded-full text-sm font-bold">
                              Pending Review
                            </span>
                          </div>

                          <div className="grid md:grid-cols-2 gap-4 mb-4">
                            <div className="bg-brand-sand rounded-lg p-4">
                              <p className="text-xs text-brand-brown-medium mb-2 font-semibold">BIO</p>
                              <p className="text-brand-brown-dark">{host.hostProfile.bio || 'No bio provided'}</p>
                            </div>
                            <div className="bg-brand-sand rounded-lg p-4">
                              <p className="text-xs text-brand-brown-medium mb-2 font-semibold">CONTACT</p>
                              <p className="text-brand-brown-dark">📞 {host.hostProfile.phone || 'Not provided'}</p>
                              {host.hostProfile.address && (
                                <p className="text-sm text-brand-brown-medium mt-1">
                                  📍 {host.hostProfile.address.city}, {host.hostProfile.address.state}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex gap-3">
                            <button
                              onClick={() => approveHost(host._id)}
                              className="flex-1 px-6 py-3 bg-brand-success text-white rounded-xl font-bold hover:bg-opacity-90 transition shadow-md hover:shadow-lg"
                            >
                              ✓ Approve as Host
                            </button>
                            <button
                              onClick={() => rejectHost(host._id)}
                              className="flex-1 px-6 py-3 bg-brand-error text-white rounded-xl font-bold hover:bg-opacity-90 transition shadow-md hover:shadow-lg"
                            >
                              ✗ Reject Application
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Overview Tab */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold text-brand-brown-dark">Recent Activity</h2>
                <div className="grid gap-4">
                  {bookings.slice(0, 5).map(booking => (
                    <div key={booking._id} className="bg-brand-sand rounded-xl p-4 hover:shadow-md transition">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <img
                            src={booking.vehicleId.images[0]}
                            alt={booking.vehicleId.title}
                            className="w-20 h-20 rounded-lg object-cover"
                          />
                          <div>
                            <h3 className="font-bold text-brand-brown-dark">{booking.vehicleId.title}</h3>
                            <p className="text-sm text-brand-brown-medium">Renter: {booking.renterId.name}</p>
                            <p className="text-sm text-brand-brown-medium">Host: {booking.hostId.name}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-lg text-brand-accent-orange">AED {booking.finalTotal.toLocaleString()}</p>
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
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-3xl font-black text-[#4a3626]">All Bookings ({bookings.length})</h2>
                  <button
                    onClick={exportBookings}
                    disabled={bookings.length === 0}
                    className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-[#8b6f47] to-[#6b5742] text-white rounded-xl font-black hover:shadow-depth-xl transition-all duration-300 disabled:opacity-50"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    Download Excel
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-brand-sand">
                      <tr>
                        <th className="px-4 py-3 text-left font-bold text-brand-brown-dark">Vehicle</th>
                        <th className="px-4 py-3 text-left font-bold text-brand-brown-dark">Renter</th>
                        <th className="px-4 py-3 text-left font-bold text-brand-brown-dark">Host</th>
                        <th className="px-4 py-3 text-left font-bold text-brand-brown-dark">Dates</th>
                        <th className="px-4 py-3 text-left font-bold text-brand-brown-dark">Amount</th>
                        <th className="px-4 py-3 text-left font-bold text-brand-brown-dark">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bookings.map(booking => (
                        <tr key={booking._id} className="border-b border-brand-brown-light hover:bg-brand-sand">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <img src={booking.vehicleId.images[0]} className="w-12 h-12 rounded object-cover" />
                              <span className="font-semibold text-brand-brown-dark">{booking.vehicleId.title}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-brand-brown-medium">{booking.renterId.name}</td>
                          <td className="px-4 py-3 text-brand-brown-medium">{booking.hostId.name}</td>
                          <td className="px-4 py-3 text-sm text-brand-brown-medium">
                            {new Date(booking.startDate).toLocaleDateString()} -
                            {new Date(booking.endDate).toLocaleDateString()}
                          </td>
                          <td className="px-4 py-3 font-bold text-brand-brown-dark">AED {booking.finalTotal.toLocaleString()}</td>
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
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-3xl font-black text-[#4a3626]">Pending Vehicle Approvals ({pendingVehicles.length})</h2>
                  <button
                    onClick={exportVehicles}
                    disabled={pendingVehicles.length === 0}
                    className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-[#8b6f47] to-[#6b5742] text-white rounded-xl font-black hover:shadow-depth-xl transition-all duration-300 disabled:opacity-50"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    Download Excel
                  </button>
                </div>
                {pendingVehicles.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="text-6xl mb-4">✅</div>
                    <p className="text-brand-brown-medium">No pending vehicle approvals</p>
                  </div>
                ) : (
                  <div className="grid gap-6">
                    {pendingVehicles.map(vehicle => (
                      <div key={vehicle._id} className="bg-white border-2 border-brand-brown-light rounded-xl overflow-hidden hover:shadow-lg transition">
                        <div className="flex gap-4 p-4">
                          <img src={vehicle.images[0]} alt={vehicle.title} className="w-48 h-32 object-cover rounded-lg" />
                          <div className="flex-1">
                            <h3 className="text-xl font-bold text-brand-brown-dark mb-2">{vehicle.title}</h3>
                            <p className="text-brand-brown-medium mb-2">{vehicle.type}</p>
                            <p className="text-sm text-brand-brown-medium">
                              Host: <span className="font-semibold">{vehicle.hostId.name}</span> ({vehicle.hostId.email})
                            </p>
                            <p className="text-lg font-bold text-brand-accent-orange mt-2">AED {vehicle.price}/night</p>
                          </div>
                          <div className="flex flex-col gap-2">
                            <button
                              onClick={() => approveVehicle(vehicle._id)}
                              className="px-6 py-3 bg-brand-success text-white rounded-xl font-bold hover:bg-opacity-90 transition"
                            >
                              ✓ Approve
                            </button>
                            <button
                              onClick={() => rejectVehicle(vehicle._id)}
                              className="px-6 py-3 bg-brand-error text-white rounded-xl font-bold hover:bg-opacity-90 transition"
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

            {/* All Vehicles Tab */}
            {activeTab === 'all-vehicles' && (
              <div>
                <h2 className="text-3xl font-black text-[#4a3626] mb-6">All Vehicles ({allVehicles.length})</h2>
                {allVehicles.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="text-6xl mb-4">🚐</div>
                    <p className="text-brand-brown-medium">No vehicles found</p>
                  </div>
                ) : (
                  <div className="grid gap-6">
                    {allVehicles.map(vehicle => (
                      <div key={vehicle._id} className="bg-white border-2 border-brand-brown-light rounded-xl overflow-hidden hover:shadow-lg transition">
                        <div className="flex gap-4 p-4">
                          {vehicle.images && vehicle.images[0] && (
                            <img src={vehicle.images[0]} alt={vehicle.title} className="w-48 h-32 object-cover rounded-lg" />
                          )}
                          <div className="flex-1">
                            <div className="flex items-start justify-between">
                              <div>
                                <h3 className="text-xl font-bold text-brand-brown-dark mb-2">{vehicle.title}</h3>
                                <p className="text-brand-brown-medium mb-2">{vehicle.type}</p>
                                <p className="text-sm text-brand-brown-medium mb-1">
                                  Host: <span className="font-semibold">{vehicle.hostId?.name || 'N/A'}</span> ({vehicle.hostId?.email || 'N/A'})
                                </p>
                                <p className="text-lg font-bold text-brand-accent-orange mt-2">AED {vehicle.price}/night</p>
                              </div>
                              <div className="flex flex-col gap-2">
                                <span className={`px-4 py-2 rounded-lg text-sm font-bold ${
                                  vehicle.approvalStatus === 'approved' ? 'bg-green-100 text-green-700' :
                                  vehicle.approvalStatus === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                                  'bg-red-100 text-red-700'
                                }`}>
                                  {vehicle.approvalStatus.toUpperCase()}
                                </span>
                                <span className={`px-4 py-2 rounded-lg text-sm font-bold ${
                                  vehicle.isActive ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-700'
                                }`}>
                                  {vehicle.isActive ? 'ACTIVE' : 'INACTIVE'}
                                </span>
                              </div>
                            </div>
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

export default AdminDashboardEnhanced;
