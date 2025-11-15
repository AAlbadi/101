
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { VehicleType } from '../types';
import { useI18n } from '../contexts/I18nContext';

export interface SearchFilters {
  location: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  vehicleType: VehicleType | '';
  priceRange: [number, number];
}

interface SearchBarProps {
  onSearch: (filters: SearchFilters) => void;
}

const SearchBar: React.FC<SearchBarProps> = ({ onSearch }) => {
  const { t, dir } = useI18n();

  const [filters, setFilters] = useState<SearchFilters>({
    location: '',
    checkIn: '',
    checkOut: '',
    guests: 1,
    vehicleType: '',
    priceRange: [0, 10000],
  });

  const [showFilters, setShowFilters] = useState(false);
  const [suggestions, setSuggestions] = useState<Array<{ label: string; lat: number; lon: number }>>([]);
  const [popularDestinations] = useState([
    { label: 'Dubai, UAE', lat: 25.2048, lon: 55.2708 },
    { label: 'Abu Dhabi, UAE', lat: 24.4539, lon: 54.3773 },
    { label: 'Sharjah, UAE', lat: 25.3463, lon: 55.4209 },
    { label: 'Ras Al Khaimah, UAE', lat: 25.7896, lon: 55.9433 },
    { label: 'Fujairah, UAE', lat: 25.1288, lon: 56.3265 },
    { label: 'Al Ain, UAE', lat: 24.2075, lon: 55.7447 },
  ]);
  const [isLoadingSuggest, setIsLoadingSuggest] = useState(false);
  const [showLocationDropdown, setShowLocationDropdown] = useState(false);
  const [showDateOptions, setShowDateOptions] = useState(false);
  const [loadingLocation, setLoadingLocation] = useState(false);
  const debounceRef = useRef<number | undefined>();
  const locationDropdownRef = useRef<HTMLDivElement>(null);
  const dateDropdownRef = useRef<HTMLDivElement>(null);
  const locationInputRef = useRef<HTMLDivElement>(null);
  const dateInputRef = useRef<HTMLDivElement>(null);

  const geocodeUrlBase = useMemo(() => {
    const custom = (import.meta as any).env.VITE_GEOCODER_URL as string | undefined;
    return custom || 'https://nominatim.openstreetmap.org/search';
  }, []);

  // Click outside handler for dropdowns
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        locationDropdownRef.current &&
        !locationDropdownRef.current.contains(event.target as Node) &&
        locationInputRef.current &&
        !locationInputRef.current.contains(event.target as Node)
      ) {
        setShowLocationDropdown(false);
      }
      if (
        dateDropdownRef.current &&
        !dateDropdownRef.current.contains(event.target as Node) &&
        dateInputRef.current &&
        !dateInputRef.current.contains(event.target as Node)
      ) {
        setShowDateOptions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, []);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowLocationDropdown(false);
        setShowDateOptions(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (!filters.location || filters.location.length < 2) {
      setSuggestions([]);
      return;
    }

    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(async () => {
      try {
        setIsLoadingSuggest(true);
        const params = new URLSearchParams({
          q: filters.location,
          format: 'json',
          addressdetails: '0',
          limit: '5',
          'accept-language': document.documentElement.lang || 'en',
        });
        const resp = await fetch(`${geocodeUrlBase}?${params.toString()}`, {
          headers: {
            'User-Agent': 'droobee-app/1.0',
          },
        });
        const data = await resp.json();
        const mapped = (data || []).map((d: any) => ({ label: d.display_name as string, lat: parseFloat(d.lat), lon: parseFloat(d.lon) }));
        setSuggestions(mapped);
      } catch {
        setSuggestions([]);
      } finally {
        setIsLoadingSuggest(false);
      }
    }, 300);
  }, [filters.location, geocodeUrlBase]);

  const handleSearch = () => {
    onSearch(filters);
    setShowLocationDropdown(false);
    setShowDateOptions(false);
  };

  const selectFlexibleDates = (type: 'weekend' | 'week' | 'month') => {
    const today = new Date();
    let checkIn = new Date(today);
    let checkOut = new Date(today);

    switch (type) {
      case 'weekend':
        // Next Friday to Sunday
        const daysUntilFriday = (5 - today.getDay() + 7) % 7 || 7;
        checkIn.setDate(today.getDate() + daysUntilFriday);
        checkOut.setDate(checkIn.getDate() + 2);
        break;
      case 'week':
        checkIn.setDate(today.getDate() + 7);
        checkOut.setDate(checkIn.getDate() + 7);
        break;
      case 'month':
        checkIn.setMonth(today.getMonth() + 1);
        checkOut.setDate(checkIn.getDate() + 7);
        break;
    }

    const newFilters = {
      ...filters,
      checkIn: checkIn.toISOString().split('T')[0],
      checkOut: checkOut.toISOString().split('T')[0],
    };
    setFilters(newFilters);

    // Close the dropdown and trigger search
    setShowDateOptions(false);
    onSearch(newFilters);
  };

  const selectDestination = (destination: { label: string; lat: number; lon: number }) => {
    const newFilters = { ...filters, location: destination.label };
    setFilters(newFilters);
    setSuggestions([]);
    setShowLocationDropdown(false);

    // Auto-trigger search when location is selected
    onSearch(newFilters);
  };

  const findNearest = async () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser');
      return;
    }

    setLoadingLocation(true);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;

        try {
          // Reverse geocode to get location name
          const params = new URLSearchParams({
            lat: latitude.toString(),
            lon: longitude.toString(),
            format: 'json',
          });
          const resp = await fetch(`${geocodeUrlBase}/reverse?${params.toString()}`, {
            headers: {
              'User-Agent': 'droobee-app/1.0',
            },
          });
          const data = await resp.json();

          const locationName = data.display_name || `${latitude.toFixed(2)}, ${longitude.toFixed(2)}`;

          setFilters({
            ...filters,
            location: locationName,
          });

          handleSearch();
        } catch (error) {
          console.error('Error getting location name:', error);
          setFilters({
            ...filters,
            location: `Near me (${latitude.toFixed(2)}, ${longitude.toFixed(2)})`,
          });
          handleSearch();
        } finally {
          setLoadingLocation(false);
        }
      },
      (error) => {
        console.error('Error getting location:', error);
        alert('Unable to get your location. Please allow location access.');
        setLoadingLocation(false);
      }
    );
  };

  const handleViewAll = () => {
    const clearedFilters = {
      location: '',
      checkIn: '',
      checkOut: '',
      guests: 1,
      vehicleType: '',
      priceRange: [0, 10000] as [number, number],
    };
    setFilters(clearedFilters);
    onSearch(clearedFilters);
    setShowLocationDropdown(false);
    setShowDateOptions(false);
  };

  return (
    <div className="w-full">
      {/* Browse All Listings Button */}
      <div className="mb-4 flex justify-center">
        <button
          onClick={handleViewAll}
          className="px-6 py-3 md:px-8 md:py-4 bg-gradient-to-r from-[#d4a574] to-[#c89865] text-white rounded-2xl font-black text-base md:text-lg hover:shadow-depth-xl hover:scale-105 transition-all duration-300 flex items-center gap-2 shadow-depth-md"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 md:h-6 md:w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
          </svg>
          <span>{t('browseAll') || 'Browse All Listings'}</span>
        </button>
      </div>

      {/* Main Search Bar */}
      <div className="bg-white rounded-3xl shadow-depth-lg border-2 border-[#d5b9a5] hover:shadow-depth-xl transition-all duration-300" dir={dir}>
        <div className="flex flex-col md:flex-row items-stretch md:divide-x-2 divide-[#e8d5c4]">
          {/* Location */}
          <div ref={locationInputRef} className="flex-1 px-6 py-4 relative border-b-2 md:border-b-0 border-[#e8d5c4]">
            <label className="block text-xs font-bold text-[#8b6f47] uppercase tracking-wide mb-1">{t('where')}</label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder={t('searchDestinations')}
                value={filters.location}
                onChange={(e) => {
                  setFilters({ ...filters, location: e.target.value });
                  setShowLocationDropdown(true);
                }}
                onFocus={() => setShowLocationDropdown(true)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleSearch();
                    setShowLocationDropdown(false);
                  }
                }}
                className="flex-1 text-base font-bold text-[#4a3626] placeholder-[#a37b73] focus:outline-none bg-transparent"
                aria-label="Search location"
              />
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  findNearest();
                }}
                disabled={loadingLocation}
                className="px-3 py-2 rounded-lg bg-gradient-to-r from-[#8b6f47] to-[#6b5742] text-white hover:shadow-lg transition-all duration-300 disabled:opacity-50 flex items-center gap-1 text-xs md:text-sm font-bold whitespace-nowrap"
                title="Find nearest listings to me"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <span className="hidden sm:inline">{loadingLocation ? '...' : t('nearMe') || 'Near Me'}</span>
                <span className="sm:hidden">📍</span>
              </button>
            </div>
            {(showLocationDropdown && (suggestions.length > 0 || filters.location === '')) && (
              <div
                ref={locationDropdownRef}
                className="absolute left-0 right-0 md:left-auto md:right-auto mt-2 w-full md:w-96 bg-white border-2 border-[#d5b9a5] rounded-2xl shadow-depth-xl z-50 animate-dropdown-appear"
                role="listbox"
                aria-label="Location suggestions"
              >
                {filters.location === '' && (
                  <div className="p-4 border-b-2 border-[#e8d5c4]">
                    <p className="text-xs font-bold text-[#8b6f47] uppercase tracking-wide mb-3">{t('popularDestinations') || 'Popular Destinations'}</p>
                    {popularDestinations.map((dest, idx) => (
                      <button
                        key={idx}
                        onClick={(e) => {
                          e.stopPropagation();
                          selectDestination(dest);
                        }}
                        className="w-full text-left px-4 py-3 hover:bg-[#f5ebe0] rounded-xl text-sm md:text-base font-bold text-[#4a3626] flex items-center gap-3 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
                        role="option"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            selectDestination(dest);
                          }
                        }}
                      >
                        <span className="text-xl">📍</span>
                        {dest.label}
                      </button>
                    ))}
                  </div>
                )}
                {suggestions.length > 0 && (
                  <div className="p-2">
                    {suggestions.map((s, idx) => (
                      <button
                        key={idx}
                        onClick={(e) => {
                          e.stopPropagation();
                          selectDestination(s);
                        }}
                        className="w-full text-left px-4 py-3 hover:bg-[#f5ebe0] rounded-xl text-sm md:text-base font-bold text-[#4a3626] flex items-center gap-3 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
                        role="option"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            selectDestination(s);
                          }
                        }}
                      >
                        <span className="text-xl">🔍</span>
                        {s.label}
                      </button>
                    ))}
                  </div>
                )}
                {isLoadingSuggest && (
                  <div className="px-4 py-3 text-sm text-[#8b6f47]">{t('searching')}</div>
                )}
              </div>
            )}
          </div>

          {/* Dates - Flexible */}
          <div ref={dateInputRef} className="flex-1 px-6 py-4 relative cursor-pointer border-b-2 md:border-b-0 border-[#e8d5c4]" onClick={() => setShowDateOptions(!showDateOptions)}>
            <label className="block text-xs font-bold text-[#8b6f47] uppercase tracking-wide mb-1">{t('when')}</label>
            <div className="text-base font-bold text-[#4a3626]">
              {filters.checkIn && filters.checkOut
                ? `${new Date(filters.checkIn).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${new Date(filters.checkOut).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
                : 'Choose dates'}
            </div>
            {showDateOptions && (
              <div
                ref={dateDropdownRef}
                className="absolute left-0 right-0 md:left-auto md:right-auto mt-2 w-full md:w-96 bg-white border-2 border-[#d5b9a5] rounded-2xl shadow-depth-xl z-50 p-4 animate-dropdown-appear"
                role="dialog"
                aria-label="Date selection"
              >
                <p className="text-xs font-bold text-[#8b6f47] uppercase tracking-wide mb-3">{t('quickSelect')}</p>
                <div className="space-y-2 mb-4">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      selectFlexibleDates('weekend');
                    }}
                    className="w-full text-left px-4 py-3 bg-[#f5ebe0] hover:bg-gradient-to-r hover:from-[#8b6f47] hover:to-[#6b5742] rounded-xl text-base font-bold text-[#4a3626] hover:text-white transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] hover:shadow-md"
                  >
                    <div className="flex justify-between items-center">
                      <span>🎉 {t('thisWeekend') || 'This Weekend'}</span>
                      <span className="text-xs">{t('friSun') || 'Fri-Sun'}</span>
                    </div>
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      selectFlexibleDates('week');
                    }}
                    className="w-full text-left px-4 py-3 bg-[#f5ebe0] hover:bg-gradient-to-r hover:from-[#8b6f47] hover:to-[#6b5742] rounded-xl text-base font-bold text-[#4a3626] hover:text-white transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] hover:shadow-md"
                  >
                    <div className="flex justify-between items-center">
                      <span>📅 {t('nextWeek') || 'Next Week'}</span>
                      <span className="text-xs">{t('days7') || '7 days'}</span>
                    </div>
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      selectFlexibleDates('month');
                    }}
                    className="w-full text-left px-4 py-3 bg-[#f5ebe0] hover:bg-gradient-to-r hover:from-[#8b6f47] hover:to-[#6b5742] rounded-xl text-base font-bold text-[#4a3626] hover:text-white transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] hover:shadow-md"
                  >
                    <div className="flex justify-between items-center">
                      <span>🌙 {t('nextMonth') || 'Next Month'}</span>
                      <span className="text-xs">{t('days7') || '7 days'}</span>
                    </div>
                  </button>
                </div>
                <div className="border-t-2 border-[#e8d5c4] pt-4">
                  <p className="text-xs font-bold text-[#8b6f47] uppercase tracking-wide mb-2">{t('orPickSpecific') || 'Or pick specific dates'}</p>
                  <div className="grid grid-cols-2 gap-2">
                    <div onClick={(e) => e.stopPropagation()}>
                      <label className="block text-xs font-bold text-[#8b6f47] mb-1">{t('checkIn') || 'Check-in'}</label>
                      <input
                        type="date"
                        value={filters.checkIn}
                        min={new Date().toISOString().split('T')[0]}
                        onChange={(e) => {
                          const newFilters = { ...filters, checkIn: e.target.value };
                          setFilters(newFilters);
                        }}
                        onClick={(e) => e.stopPropagation()}
                        className="w-full px-3 py-2 border-2 border-[#d5b9a5] rounded-lg text-sm font-bold text-[#4a3626] focus:outline-none focus:ring-2 focus:ring-[#8b6f47]"
                      />
                    </div>
                    <div onClick={(e) => e.stopPropagation()}>
                      <label className="block text-xs font-bold text-[#8b6f47] mb-1">{t('checkOut') || 'Check-out'}</label>
                      <input
                        type="date"
                        value={filters.checkOut}
                        min={filters.checkIn || new Date().toISOString().split('T')[0]}
                        onChange={(e) => {
                          const newFilters = { ...filters, checkOut: e.target.value };
                          setFilters(newFilters);
                        }}
                        onClick={(e) => e.stopPropagation()}
                        className="w-full px-3 py-2 border-2 border-[#d5b9a5] rounded-lg text-sm font-bold text-[#4a3626] focus:outline-none focus:ring-2 focus:ring-[#8b6f47]"
                      />
                    </div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSearch();
                      setShowDateOptions(false);
                    }}
                    className="w-full mt-3 px-4 py-2 bg-gradient-to-r from-[#8b6f47] to-[#6b5742] text-white rounded-lg font-bold hover:shadow-lg transition-all"
                  >
                    {t('apply') || 'Apply Dates'}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Guests */}
          <div className="flex-1 px-6 py-4 border-b-2 md:border-b-0 border-[#e8d5c4]">
            <label className="block text-xs font-bold text-[#8b6f47] uppercase tracking-wide mb-1">{t('guests')}</label>
            <select
              value={filters.guests}
              onChange={(e) => setFilters({ ...filters, guests: parseInt(e.target.value) || 1 })}
              className="w-full text-base font-bold text-[#4a3626] focus:outline-none bg-transparent cursor-pointer"
            >
              <option value="1">Any capacity</option>
              <option value="2">2+ guests</option>
              <option value="3">3+ guests</option>
              <option value="4">4+ guests</option>
              <option value="5">5+ guests</option>
              <option value="6">6+ guests</option>
              <option value="7">7+ guests</option>
              <option value="8">8+ guests</option>
              <option value="9">9+ guests</option>
              <option value="10">10+ guests</option>
            </select>
          </div>

          {/* Search Button */}
          <div className="px-2 md:px-4 py-2 flex items-center justify-center md:justify-start">
            <button
              onClick={handleSearch}
              className="group bg-gradient-to-r from-[#8b6f47] to-[#6b5742] text-white rounded-full px-6 py-3 md:px-10 md:py-5 hover:shadow-depth-xl hover:scale-110 active:scale-95 transition-all duration-300 flex items-center justify-center gap-2 font-black text-base md:text-lg w-full md:w-auto relative overflow-hidden"
              aria-label="Search for RVs"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700"></div>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 md:h-6 md:w-6 relative z-10" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
              </svg>
              <span className="relative z-10">{t('search')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Filters Toggle */}
      <div className="mt-4 md:mt-6 flex flex-col md:flex-row md:items-center md:justify-between gap-3 md:gap-4">
        <div className="flex flex-wrap items-center gap-2 md:gap-3">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="px-4 py-2 md:px-6 md:py-3 rounded-xl md:rounded-2xl border-2 border-[#8b6f47] text-[#8b6f47] hover:bg-[#8b6f47] hover:text-white font-black transition-all duration-300 flex items-center shadow-depth-sm hover:shadow-depth-lg text-sm md:text-base"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 md:h-5 md:w-5 mr-1.5 md:mr-2" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M3 3a1 1 0 011-1h12a1 1 0 011 1v3a1 1 0 01-.293.707L12 11.414V15a1 1 0 01-.293.707l-2 2A1 1 0 018 17v-5.586L3.293 6.707A1 1 0 013 6V3z" clipRule="evenodd" />
            </svg>
            {showFilters ? t('hideFilters') : t('moreFilters')}
          </button>

          {/* Clear All Filters Button */}
          {(filters.location || filters.checkIn || filters.checkOut || filters.vehicleType || filters.guests > 1 || filters.priceRange[0] > 0 || filters.priceRange[1] < 10000) && (
            <button
              onClick={() => {
                const clearedFilters = {
                  location: '',
                  checkIn: '',
                  checkOut: '',
                  guests: 1,
                  vehicleType: '',
                  priceRange: [0, 10000] as [number, number],
                };
                setFilters(clearedFilters);
                onSearch(clearedFilters);
              }}
              className="px-4 py-2 md:px-6 md:py-3 rounded-xl md:rounded-2xl border-2 border-red-400 text-red-600 hover:bg-red-50 font-black transition-all duration-300 flex items-center shadow-depth-sm hover:shadow-depth-lg text-sm md:text-base"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 md:h-5 md:w-5 mr-1.5 md:mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
              </svg>
              {t('clearAll')}
            </button>
          )}
        </div>

        <div className="flex gap-2 flex-wrap overflow-x-auto pb-2">
          {filters.location && (
            <span className="px-4 py-2 bg-gradient-to-r from-[#8b6f47] to-[#6b5742] text-white rounded-xl text-sm font-bold shadow-depth-sm flex items-center gap-2">
              📍 {filters.location}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  const newFilters = { ...filters, location: '' };
                  setFilters(newFilters);
                  onSearch(newFilters);
                }}
                className="hover:bg-white/20 rounded-full p-1"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </span>
          )}
          {filters.vehicleType && (
            <span className="px-4 py-2 bg-gradient-to-r from-[#d4a574] to-[#c89865] text-white rounded-xl text-sm font-bold shadow-depth-sm flex items-center gap-2">
              🚐 {filters.vehicleType}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  const newFilters = { ...filters, vehicleType: '' };
                  setFilters(newFilters);
                  onSearch(newFilters);
                }}
                className="hover:bg-white/20 rounded-full p-1"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </span>
          )}
          {(filters.checkIn || filters.checkOut) && (
            <span className="px-4 py-2 bg-gradient-to-r from-[#8b6f47] to-[#6b5742] text-white rounded-xl text-sm font-bold shadow-depth-sm flex items-center gap-2">
              📅 {filters.checkIn ? new Date(filters.checkIn).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '?'} - {filters.checkOut ? new Date(filters.checkOut).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '?'}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  const newFilters = { ...filters, checkIn: '', checkOut: '' };
                  setFilters(newFilters);
                  onSearch(newFilters);
                }}
                className="hover:bg-white/20 rounded-full p-1"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </span>
          )}
        </div>
      </div>

      {/* Expanded Filters */}
      {showFilters && (
        <div
          className="mt-4 bg-white rounded-2xl shadow-xl p-6 border-2 border-[#8b6f47]"
          style={{ animation: 'slideDown 0.3s ease-out' }}
        >
          <h3 className="text-lg font-bold text-[#4a3626] mb-4">Filter Your Search</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Vehicle Type */}
            <div>
              <label className="block text-sm font-semibold text-[#4a3626] mb-2">🚐 Vehicle Type</label>
              <select
                value={filters.vehicleType}
                onChange={(e) => setFilters({ ...filters, vehicleType: e.target.value as VehicleType | '' })}
                className="w-full p-3 border-2 border-[#d5b9a5] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#8b6f47] focus:border-[#8b6f47] transition-all"
              >
                <option value="">Any Type</option>
                <option value={VehicleType.RV}>RV</option>
                <option value={VehicleType.Camper}>Camper</option>
                <option value={VehicleType.Trailer}>Trailer</option>
              </select>
            </div>

            {/* Price Range */}
            <div>
              <label className="block text-sm font-semibold text-[#4a3626] mb-2">
                💰 Price Range (${filters.priceRange[0]} - ${filters.priceRange[1]} per night)
              </label>
              <div className="flex items-center space-x-4">
                <input
                  type="number"
                  min="0"
                  max="2000"
                  value={filters.priceRange[0]}
                  onChange={(e) => setFilters({ ...filters, priceRange: [parseInt(e.target.value) || 0, filters.priceRange[1]] })}
                  className="w-full p-3 border-2 border-[#d5b9a5] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#8b6f47] focus:border-[#8b6f47] transition-all"
                  placeholder="Min"
                />
                <span className="text-[#8b6f47] font-bold">→</span>
                <input
                  type="number"
                  min="0"
                  max="2000"
                  value={filters.priceRange[1]}
                  onChange={(e) => setFilters({ ...filters, priceRange: [filters.priceRange[0], parseInt(e.target.value) || 2000] })}
                  className="w-full p-3 border-2 border-[#d5b9a5] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#8b6f47] focus:border-[#8b6f47] transition-all"
                  placeholder="Max"
                />
              </div>
            </div>
          </div>

          <div className="mt-6 flex justify-end gap-3">
            <button
              onClick={() => {
                setFilters({
                  location: '',
                  checkIn: '',
                  checkOut: '',
                  guests: 2,
                  vehicleType: '',
                  priceRange: [0, 2000],
                });
                handleSearch();
              }}
              className="px-6 py-2 text-sm font-semibold text-[#4a3626] hover:bg-[#f5ebe0] rounded-xl border-2 border-[#d5b9a5] transition-all"
            >
              {t('clearAll')}
            </button>
            <button
              onClick={() => {
                handleSearch();
                setShowFilters(false);
              }}
              className="px-8 py-2 bg-gradient-to-r from-[#8b6f47] to-[#6b5742] text-white rounded-xl hover:shadow-xl hover:scale-105 transition-all duration-300 font-bold"
            >
              {t('applyFilters')}
            </button>
          </div>
        </div>
      )}

      <style>{`
        @keyframes slideDown {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes dropdown-appear {
          from {
            opacity: 0;
            transform: translateY(-8px) scale(0.98);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        .animate-dropdown-appear {
          animation: dropdown-appear 0.2s cubic-bezier(0.16, 1, 0.3, 1);
        }
      `}</style>
    </div>
  );
};

export default SearchBar;
