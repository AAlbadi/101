import React, { useState, useRef, useEffect } from 'react';
import { useJsApiLoader } from '@react-google-maps/api';

const libraries: ("places")[] = ["places"];

interface GooglePlacesAutocompleteProps {
  onPlaceSelected: (place: {
    address: string;
    city: string;
    state: string;
    country: string;
    zipCode: string;
    lat: number;
    lng: number;
    formattedAddress: string;
  }) => void;
  initialValue?: string;
  placeholder?: string;
}

const GooglePlacesAutocomplete: React.FC<GooglePlacesAutocompleteProps> = ({
  onPlaceSelected,
  initialValue = '',
  placeholder = 'Search for a location...'
}) => {
  const [value, setValue] = useState(initialValue);
  const [showManualEntry, setShowManualEntry] = useState(false);
  const [manualLocation, setManualLocation] = useState({
    city: '',
    state: '',
    country: '',
    lat: '',
    lng: '',
  });
  const inputRef = useRef<HTMLInputElement>(null);
  const autocompleteRef = useRef<google.maps.places.Autocomplete | null>(null);

  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

  const { isLoaded, loadError } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: apiKey,
    libraries,
  });

  useEffect(() => {
    if (isLoaded && inputRef.current && !autocompleteRef.current) {
      try {
        // Initialize autocomplete
        autocompleteRef.current = new window.google.maps.places.Autocomplete(inputRef.current, {
          types: ['geocode', 'establishment'],
          fields: ['address_components', 'formatted_address', 'geometry', 'name'],
        });

        // Add place changed listener
        autocompleteRef.current.addListener('place_changed', () => {
          const place = autocompleteRef.current?.getPlace();

          if (place && place.address_components) {
            let address = '';
            let city = '';
            let state = '';
            let country = '';
            let zipCode = '';

            // Parse address components
            place.address_components.forEach((component) => {
              const types = component.types;

              if (types.includes('street_number')) {
                address = component.long_name + ' ';
              }
              if (types.includes('route')) {
                address += component.long_name;
              }
              if (types.includes('locality') || types.includes('administrative_area_level_2')) {
                city = component.long_name;
              }
              if (types.includes('administrative_area_level_1')) {
                state = component.long_name;
              }
              if (types.includes('country')) {
                country = component.long_name;
              }
              if (types.includes('postal_code')) {
                zipCode = component.long_name;
              }
            });

            const lat = place.geometry?.location?.lat() || 0;
            const lng = place.geometry?.location?.lng() || 0;

            setValue(place.formatted_address || place.name || '');

            onPlaceSelected({
              address: address.trim() || place.name || '',
              city,
              state,
              country,
              zipCode,
              lat,
              lng,
              formattedAddress: place.formatted_address || place.name || '',
            });
          }
        });
      } catch (error) {
        console.error('Google Maps Autocomplete error:', error);
        setShowManualEntry(true);
      }
    }
  }, [isLoaded, onPlaceSelected]);

  const handleManualSubmit = () => {
    if (manualLocation.city && manualLocation.country && manualLocation.lat && manualLocation.lng) {
      const formattedAddress = `${manualLocation.city}, ${manualLocation.state ? manualLocation.state + ', ' : ''}${manualLocation.country}`;
      onPlaceSelected({
        address: formattedAddress,
        city: manualLocation.city,
        state: manualLocation.state,
        country: manualLocation.country,
        zipCode: '',
        lat: parseFloat(manualLocation.lat),
        lng: parseFloat(manualLocation.lng),
        formattedAddress,
      });
      setValue(formattedAddress);
      setShowManualEntry(false);
    }
  };

  // Show manual entry if Google Maps failed to load
  if (loadError || showManualEntry) {
    return (
      <div className="space-y-4">
        <div className="bg-yellow-50 border-2 border-yellow-400 rounded-lg p-4">
          <p className="text-sm font-bold text-yellow-800 mb-2">
            ⚠️ Google Maps unavailable. Please enter location manually:
          </p>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              placeholder="City *"
              value={manualLocation.city}
              onChange={(e) => setManualLocation({ ...manualLocation, city: e.target.value })}
              className="px-3 py-2 border-2 border-[#d5b9a5] rounded-lg text-sm font-bold"
            />
            <input
              type="text"
              placeholder="State/Province"
              value={manualLocation.state}
              onChange={(e) => setManualLocation({ ...manualLocation, state: e.target.value })}
              className="px-3 py-2 border-2 border-[#d5b9a5] rounded-lg text-sm font-bold"
            />
            <input
              type="text"
              placeholder="Country *"
              value={manualLocation.country}
              onChange={(e) => setManualLocation({ ...manualLocation, country: e.target.value })}
              className="px-3 py-2 border-2 border-[#d5b9a5] rounded-lg text-sm font-bold"
            />
            <input
              type="number"
              step="0.000001"
              placeholder="Latitude * (e.g. 25.2048)"
              value={manualLocation.lat}
              onChange={(e) => setManualLocation({ ...manualLocation, lat: e.target.value })}
              className="px-3 py-2 border-2 border-[#d5b9a5] rounded-lg text-sm font-bold"
            />
            <input
              type="number"
              step="0.000001"
              placeholder="Longitude * (e.g. 55.2708)"
              value={manualLocation.lng}
              onChange={(e) => setManualLocation({ ...manualLocation, lng: e.target.value })}
              className="px-3 py-2 border-2 border-[#d5b9a5] rounded-lg text-sm font-bold"
            />
          </div>
          <button
            type="button"
            onClick={handleManualSubmit}
            className="mt-3 px-4 py-2 bg-[#8b6f47] text-white rounded-lg font-bold hover:bg-[#6b5742] w-full"
          >
            Set Location
          </button>
          <p className="text-xs text-[#8b6f47] mt-2">
            💡 Tip: Get coordinates from <a href="https://www.google.com/maps" target="_blank" rel="noopener noreferrer" className="underline">Google Maps</a> (right-click on map → coordinates)
          </p>
        </div>
      </div>
    );
  }

  if (!isLoaded) {
    return (
      <div className="w-full px-4 py-3 border-2 border-[#d5b9a5] rounded-lg bg-[#f5ebe0] text-[#8b6f47]">
        Loading Google Maps...
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={placeholder}
          className="w-full px-4 py-3 border-2 border-[#d5b9a5] rounded-lg text-base font-bold text-[#4a3626] placeholder-[#a37b73] focus:outline-none focus:ring-2 focus:ring-[#8b6f47] focus:border-[#8b6f47] transition-all"
        />
        <div className="absolute right-3 top-1/2 -translate-y-1/2 text-xl pointer-events-none">
          📍
        </div>
      </div>
      <button
        type="button"
        onClick={() => setShowManualEntry(true)}
        className="text-xs text-[#8b6f47] hover:text-[#4a3626] font-bold underline"
      >
        Can't find your location? Enter manually
      </button>
    </div>
  );
};

export default GooglePlacesAutocomplete;
