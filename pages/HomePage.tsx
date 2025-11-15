
import React, { useState, useMemo } from 'react';
import type { Vehicle } from '../types';
import VehicleCard from '../components/VehicleCard';
import SearchBar, { SearchFilters } from '../components/SearchBar';
import MapView from '../components/MapView';
import Hero from '../components/Hero';
import { useI18n } from '../contexts/I18nContext';

interface HomePageProps {
  vehicles: Vehicle[];
}

const HomePage: React.FC<HomePageProps> = ({ vehicles }) => {
  const { t } = useI18n();
  const [showMap, setShowMap] = useState(true);
  const [filters, setFilters] = useState<SearchFilters>({
    location: '',
    checkIn: '',
    checkOut: '',
    guests: 1,
    vehicleType: '',
    priceRange: [0, 10000],
  });

  // Filter vehicles based on search criteria
  const filteredVehicles = useMemo(() => {
    console.log('Filtering', vehicles.length, 'vehicles with filters:', filters);

    // If all filters are at default (browse all), show everything
    const isBrowseAll = !filters.location &&
                        !filters.checkIn &&
                        !filters.checkOut &&
                        !filters.vehicleType &&
                        filters.guests <= 1 &&
                        filters.priceRange[0] === 0 &&
                        filters.priceRange[1] >= 10000;

    if (isBrowseAll) {
      console.log('Browse All mode - showing all', vehicles.length, 'vehicles');
      return vehicles;
    }

    const result = vehicles.filter((vehicle) => {
      // Location filter - check multiple fields for flexibility
      if (filters.location && filters.location.trim() !== '') {
        const searchTerm = filters.location.toLowerCase();
        const locationMatch = vehicle.location?.toLowerCase().includes(searchTerm);

        // Also check city, state, country if available
        // @ts-ignore - these fields might exist on the vehicle object
        const cityMatch = vehicle.city?.toLowerCase().includes(searchTerm);
        // @ts-ignore
        const stateMatch = vehicle.state?.toLowerCase().includes(searchTerm);
        // @ts-ignore
        const countryMatch = vehicle.country?.toLowerCase().includes(searchTerm);

        if (!locationMatch && !cityMatch && !stateMatch && !countryMatch) {
          return false;
        }
      }

      // Vehicle type filter
      if (filters.vehicleType && filters.vehicleType !== '' && vehicle.type !== filters.vehicleType) {
        return false;
      }

      // Capacity filter (guests) - only apply if guests > 1
      if (filters.guests > 1 && vehicle.capacity < filters.guests) {
        return false;
      }

      // Price range filter - with reasonable bounds
      if (vehicle.pricePerDay < filters.priceRange[0] || vehicle.pricePerDay > filters.priceRange[1]) {
        return false;
      }

      return true;
    });
    console.log('Filtered to', result.length, 'vehicles');
    return result;
  }, [vehicles, filters]);

  const handleSearch = (newFilters: SearchFilters) => {
    setFilters(newFilters);
  };

  return (
    <div className="flex flex-col h-full bg-gradient-to-br from-[#f5ebe0] via-[#e8d5c4] to-[#d5b9a5]">
      {/* Hero Section */}
      <Hero />

      {/* Search Bar - Fixed at top */}
      <div className="bg-white backdrop-blur-md border-b border-gray-200 sticky top-16 md:top-24 z-40 shadow-sm">
        <div className="container mx-auto px-4 sm:px-6 md:px-8 py-4 md:py-6">
          <SearchBar onSearch={handleSearch} />
        </div>
      </div>

            {/* Main Content Area - Split View */}
            <div className="flex-1 relative lg:flex">
              {/* Listings Section - Scrollable */}
              <div className={`${showMap ? 'hidden lg:block lg:w-1/2' : 'w-full'} overflow-y-auto bg-gradient-to-br from-[#f5ebe0] via-[#e8d5c4] to-[#d5b9a5] h-full`}>
                <div className="container mx-auto px-4 sm:px-6 md:px-8 py-4 md:py-8">
                  {/* Results Header */}
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 md:mb-8 gap-4">
                    <div className="bg-gradient-to-r from-[#8b6f47] to-[#6b5742] backdrop-blur-sm px-4 py-3 sm:px-6 sm:py-4 md:px-8 md:py-5 rounded-2xl shadow-depth-lg w-full sm:w-auto">
                      <h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-white">
                        {filteredVehicles.length} {filteredVehicles.length === 1 ? t('stay') : t('stays')}
                      </h2>
                      {filters.location && (
                        <p className="text-base sm:text-lg md:text-xl font-medium text-[#f5ebe0] mt-1">{t('in')} {filters.location}</p>
                      )}
                    </div>
      
                    {/* Toggle Map Button (Mobile/Tablet) */}
                    <button
                      onClick={() => setShowMap(!showMap)}
                      className="lg:hidden flex items-center px-5 py-3 border-2 border-[#6b5742] text-[#4a3626] bg-white rounded-xl hover:bg-[#f5ebe0] transition-all duration-300 text-base font-bold shadow-depth-sm"
                    >
                      {showMap ? (
                        <>
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 6h16M4 12h16M4 18h16" />
                          </svg>
                          {t('showList')}
                        </>
                      ) : (
                        <>
                          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                          </svg>
                          {t('showMap')}
                        </>
                      )}
                    </button>
      
                    {/* Toggle Map Button (Desktop) */}
                    <button
                      onClick={() => setShowMap(!showMap)}
                      className="hidden lg:flex items-center px-6 py-3.5 bg-gradient-to-r from-[#8b6f47] to-[#6b5742] text-white rounded-xl hover:shadow-depth-lg hover:scale-105 transition-all duration-300 text-lg font-bold shadow-depth-md"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                      </svg>
                      {showMap ? t('hideMap') : t('showMap')}
                    </button>
                  </div>
      
                  {/* Vehicle Grid */}
                  {filteredVehicles.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6 md:gap-8">
                      {filteredVehicles.map((vehicle, index) => (
                        <div
                          key={vehicle.id}
                          style={{
                            animation: `fadeInUp 0.5s ease-out ${index * 0.05}s both`,
                          }}
                        >
                          <VehicleCard vehicle={vehicle} />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-24 bg-white backdrop-blur-sm rounded-3xl shadow-depth-lg border-2 border-[#d5b9a5]">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-24 w-24 text-[#8b6f47] mx-auto mb-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <h3 className="text-3xl font-extrabold text-[#4a3626] mb-3">{t('noMatches')}</h3>
                      <p className="text-xl text-[#6b5742]">{t('adjustSearch')}</p>
                    </div>
                  )}
                </div>
              </div>
      
              {/* Map Section - Fixed */}
              <div className={`${showMap ? 'block' : 'hidden'} lg:block lg:w-1/2 sticky top-0 h-screen`}>
                <MapView vehicles={filteredVehicles} />
              </div>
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

export default HomePage;
