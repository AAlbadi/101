
import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { mockUsers } from './data/mockData';
import Header from './components/Header';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import VehicleDetailPage from './pages/VehicleDetailPage';
import HostDashboardPage from './pages/HostDashboardPage';
import RenterDashboardPage from './pages/RenterDashboardPage';
import BecomeHostPage from './pages/BecomeHostPage';
import VerifyEmailPage from './pages/VerifyEmailPage';
import AdminDashboard from './pages/AdminDashboardEnhanced';
import MyBookings from './pages/MyBookings';
import HostDashboard from './pages/HostDashboard';
import HostAddVehicle from './pages/HostAddVehicle';
import AboutPage from './pages/AboutPage';
import HelpPage from './pages/HelpPage';
import ContactPage from './pages/ContactPage';
import { I18nProvider, useI18n } from './contexts/I18nContext';
import type { Vehicle } from './types';

const AppContent: React.FC = () => {
  const { t } = useI18n();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);

  // Fetch vehicles from API
  useEffect(() => {
    const fetchVehicles = async () => {
      try {
        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5001';
        const response = await fetch(`${apiUrl}/api/vehicles`);
        if (response.ok) {
          const data = await response.json();

          // Transform API data to match frontend Vehicle type
          const transformedVehicles = (data.vehicles || []).map((v: any) => ({
            id: v._id,
            hostId: typeof v.hostId === 'object' ? v.hostId._id : v.hostId,
            title: v.title,
            type: v.type,
            pricePerDay: v.price || v.pricePerDay,
            location: v.location?.city || v.location?.address || v.location || '',
            coordinates: {
              lat: v.location?.coordinates?.lat || 0,
              lng: v.location?.coordinates?.lng || 0,
            },
            rating: v.rating?.average || v.rating || 0,
            reviewCount: v.rating?.count || v.reviewCount || 0,
            photos: v.images || v.photos || [],
            capacity: v.sleeps || v.capacity || 1,
            features: v.amenities || v.features || [],
            description: v.description || '',
            addons: v.addons || [],
            withDriver: v.withDriver || false,
            deliveryAvailable: v.deliveryAvailable || false,
          }));

          console.log('✅ Loaded vehicles:', transformedVehicles.length);
          console.log('First vehicle:', transformedVehicles[0]);
          setVehicles(transformedVehicles);
        } else {
          console.error('Failed to fetch vehicles:', response.statusText);
        }
      } catch (error) {
        console.error('Error fetching vehicles:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchVehicles();
  }, []);

  if (loading) {
    return (
      <div className="bg-gradient-to-br from-[#f5ebe0] via-[#e8d5c4] to-[#d5b9a5] min-h-screen font-sans flex items-center justify-center">
        <div className="text-center bg-white backdrop-blur-sm p-12 rounded-3xl shadow-depth-xl border-2 border-[#d5b9a5]">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-[#8b6f47] border-t-transparent mx-auto mb-6"></div>
          <p className="text-2xl font-black text-[#4a3626]">{t('loadingVehicles')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-br from-[#f5ebe0] via-[#e8d5c4] to-[#d5b9a5] min-h-screen font-sans flex flex-col">
      <Header user={null} />
      <main className="flex-grow">
        <Routes>
          <Route path="/" element={<HomePage vehicles={vehicles} />} />
          <Route path="/vehicle/:id" element={<VehicleDetailPage vehicles={vehicles} users={mockUsers} />} />
          <Route path="/dashboard/host" element={<HostDashboardPage />} />
          <Route path="/dashboard/renter" element={<RenterDashboardPage />} />
          <Route path="/become-host" element={<BecomeHostPage />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />

          {/* New Dashboard Routes */}
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/my-bookings" element={<MyBookings />} />
          <Route path="/host/dashboard" element={<HostDashboard />} />
          <Route path="/host/add-vehicle" element={<HostAddVehicle />} />

          {/* Info Pages */}
          <Route path="/about" element={<AboutPage />} />
          <Route path="/help" element={<HelpPage />} />
          <Route path="/contact" element={<ContactPage />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
};

const App: React.FC = () => {
  return (
    <BrowserRouter>
      <I18nProvider>
        <AuthProvider>
          <AppContent />
        </AuthProvider>
      </I18nProvider>
    </BrowserRouter>
  );
};

export default App;
