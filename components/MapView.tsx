
import React, { useState, useCallback, useMemo } from 'react';
import { GoogleMap, useJsApiLoader, OverlayView, InfoWindow } from '@react-google-maps/api';
import type { Vehicle } from '../types';
import { Link } from 'react-router-dom';

interface MapViewProps {
  vehicles: Vehicle[];
  onMarkerClick?: (vehicle: Vehicle) => void;
}

const mapContainerStyle = {
  width: '100%',
  height: '100%',
};

const MapView: React.FC<MapViewProps> = ({ vehicles, onMarkerClick }) => {
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [hoveredVehicle, setHoveredVehicle] = useState<string | null>(null);
  const [map, setMap] = useState<google.maps.Map | null>(null);

  // Get API key from environment or use a placeholder
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || 'YOUR_API_KEY_HERE';

  const { isLoaded } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: apiKey,
  });

  // Calculate center based on vehicles
  const center = useMemo(() => {
    if (vehicles.length === 0) {
      return { lat: 24.4539, lng: 54.3773 }; // Default to UAE
    }

    const avgLat = vehicles.reduce((sum, v) => sum + v.coordinates.lat, 0) / vehicles.length;
    const avgLng = vehicles.reduce((sum, v) => sum + v.coordinates.lng, 0) / vehicles.length;

    return { lat: avgLat, lng: avgLng };
  }, [vehicles]);

  const onLoad = useCallback((map: google.maps.Map) => {
    setMap(map);

    // Fit bounds to show all markers
    if (vehicles.length > 0) {
      const bounds = new window.google.maps.LatLngBounds();
      vehicles.forEach(vehicle => {
        bounds.extend(new window.google.maps.LatLng(vehicle.coordinates.lat, vehicle.coordinates.lng));
      });
      map.fitBounds(bounds);
    }
  }, [vehicles]);

  const onUnmount = useCallback(() => {
    setMap(null);
  }, []);

  if (!isLoaded) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#f5ebe0] to-[#e8d5c4]">
        <div className="text-center bg-white/90 backdrop-blur-sm p-8 rounded-3xl shadow-depth-xl">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-[#8b6f47] border-t-transparent mx-auto mb-4"></div>
          <p className="mt-4 text-[#4a3626] font-bold text-lg">Loading map...</p>
        </div>
      </div>
    );
  }

  return (
    <GoogleMap
      mapContainerStyle={mapContainerStyle}
      center={center}
      zoom={6}
      onLoad={onLoad}
      onUnmount={onUnmount}
      options={{
        streetViewControl: false,
        mapTypeControl: false,
        fullscreenControl: false,
        zoomControl: true,
        gestureHandling: 'greedy',
        disableDefaultUI: true,
        clickableIcons: false,
        zoomControlOptions: {
          position: window.google?.maps?.ControlPosition?.RIGHT_CENTER,
        },
        styles: [
          // Airbnb-style modern map
          {
            featureType: 'administrative',
            elementType: 'geometry',
            stylers: [{ visibility: 'off' }]
          },
          {
            featureType: 'administrative.land_parcel',
            stylers: [{ visibility: 'off' }]
          },
          {
            featureType: 'administrative.neighborhood',
            stylers: [{ visibility: 'off' }]
          },
          {
            featureType: 'poi',
            stylers: [{ visibility: 'off' }]
          },
          {
            featureType: 'poi.park',
            elementType: 'geometry.fill',
            stylers: [{ color: '#c8e6c9' }, { visibility: 'on' }]
          },
          {
            featureType: 'road',
            elementType: 'labels',
            stylers: [{ visibility: 'simplified' }]
          },
          {
            featureType: 'road',
            elementType: 'labels.icon',
            stylers: [{ visibility: 'off' }]
          },
          {
            featureType: 'road.arterial',
            elementType: 'geometry',
            stylers: [{ color: '#ffffff' }]
          },
          {
            featureType: 'road.highway',
            elementType: 'geometry',
            stylers: [{ color: '#ffd89a' }]
          },
          {
            featureType: 'road.highway',
            elementType: 'geometry.stroke',
            stylers: [{ color: '#f5c276' }]
          },
          {
            featureType: 'road.local',
            elementType: 'geometry',
            stylers: [{ color: '#ffffff' }]
          },
          {
            featureType: 'transit',
            stylers: [{ visibility: 'off' }]
          },
          {
            featureType: 'water',
            elementType: 'geometry.fill',
            stylers: [{ color: '#b3d9e6' }]
          },
          {
            featureType: 'water',
            elementType: 'labels.text',
            stylers: [{ visibility: 'simplified' }]
          },
          {
            featureType: 'landscape',
            elementType: 'geometry',
            stylers: [{ color: '#f5f1e8' }]
          },
          {
            featureType: 'landscape.natural',
            elementType: 'geometry.fill',
            stylers: [{ color: '#f5ebe0' }]
          },
          {
            featureType: 'landscape.man_made',
            elementType: 'geometry.fill',
            stylers: [{ color: '#fafaf8' }]
          },
          {
            featureType: 'road.highway',
            elementType: 'labels.text.fill',
            stylers: [{ color: '#8b6f47' }]
          },
          {
            featureType: 'road',
            elementType: 'labels.text.fill',
            stylers: [{ color: '#6b5742' }]
          }
        ]
      }}
    >
      {vehicles.map((vehicle) => (
        <OverlayView
          key={vehicle.id}
          position={vehicle.coordinates}
          mapPaneName={OverlayView.OVERLAY_MOUSE_TARGET}
        >
          <div
            onClick={() => {
              setSelectedVehicle(vehicle);
              if (onMarkerClick) {
                onMarkerClick(vehicle);
              }
            }}
            onMouseEnter={() => setHoveredVehicle(vehicle.id)}
            onMouseLeave={() => setHoveredVehicle(null)}
            className={`cursor-pointer transition-all duration-300 transform ${
              selectedVehicle?.id === vehicle.id || hoveredVehicle === vehicle.id
                ? 'scale-110 -translate-y-1'
                : 'scale-100'
            }`}
            style={{ transform: 'translate(-50%, -50%)' }}
          >
            <div
              className={`px-4 py-2 rounded-xl font-black text-xs shadow-depth-md border-2 transition-all duration-300 min-w-[80px] text-center ${
                selectedVehicle?.id === vehicle.id
                  ? 'bg-[#4a3626] text-white border-[#4a3626] scale-110'
                  : hoveredVehicle === vehicle.id
                  ? 'bg-[#6b5742] text-white border-[#6b5742] scale-105'
                  : 'bg-white text-[#4a3626] border-[#8b6f47] hover:shadow-depth-lg hover:scale-105'
              }`}
            >
              <span className="whitespace-nowrap block">AED {vehicle.pricePerDay}</span>
            </div>
          </div>
        </OverlayView>
      ))}

      {selectedVehicle && (
        <InfoWindow
          position={selectedVehicle.coordinates}
          onCloseClick={() => setSelectedVehicle(null)}
          options={{
            pixelOffset: new window.google.maps.Size(0, -10),
            maxWidth: 300,
          }}
        >
          <Link to={`/vehicle/${selectedVehicle.id}`} className="block">
            <div className="overflow-hidden">
              <img
                src={selectedVehicle.photos[0]}
                alt={selectedVehicle.title}
                className="w-full h-40 object-cover rounded-xl mb-3 hover:scale-105 transition-transform duration-300"
              />
              <h3 className="font-extrabold text-[#4a3626] text-lg mb-1 leading-tight">{selectedVehicle.title}</h3>
              <p className="text-sm text-[#6b5742] mb-2 font-medium">{selectedVehicle.location}</p>
              <div className="flex items-center gap-2 mb-3">
                <div className="flex items-center bg-[#8b6f47]/15 px-2 py-1 rounded-lg">
                  <span className="text-[#d4a574] text-base">★</span>
                  <span className="text-sm text-[#4a3626] ml-1 font-bold">
                    {typeof selectedVehicle.rating === 'number' ? selectedVehicle.rating.toFixed(1) : '0.0'}
                  </span>
                </div>
                <span className="text-xs text-[#8b6f47] font-medium">
                  ({selectedVehicle.reviewCount || 0} reviews)
                </span>
              </div>
              <div className="pt-3 border-t-2 border-[#e8d5c4]">
                <div className="flex items-baseline gap-1">
                  <span className="text-xl font-black text-[#4a3626]">AED {selectedVehicle.pricePerDay}</span>
                  <span className="text-sm font-medium text-[#6b5742]">/ night</span>
                </div>
              </div>
            </div>
          </Link>
        </InfoWindow>
      )}
    </GoogleMap>
  );
};

export default MapView;
