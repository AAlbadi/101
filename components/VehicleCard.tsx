
import React, { useState } from 'react';
import type { Vehicle } from '../types';
import { Link } from 'react-router-dom';

interface VehicleCardProps {
  vehicle: Vehicle;
}

const VehicleCard: React.FC<VehicleCardProps> = ({ vehicle }) => {
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  const nextImage = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentImageIndex((prev) => (prev + 1) % vehicle.photos.length);
  };

  const prevImage = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setCurrentImageIndex((prev) => (prev - 1 + vehicle.photos.length) % vehicle.photos.length);
  };

  return (
    <Link to={`/vehicle/${vehicle.id}`} className="group block h-full">
      <div
        className="relative h-full flex flex-col transition-all duration-500 hover:shadow-depth-xl hover:-translate-y-2 rounded-3xl bg-white overflow-hidden shadow-depth-md"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {/* Image Container */}
        <div className="relative w-full aspect-[4/3] bg-gradient-to-br from-[#f5ebe0] to-[#e8d5c4] overflow-hidden">
          <img
            src={vehicle.photos[currentImageIndex]}
            alt={vehicle.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
          />

          {/* Favorite Button */}
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            className="absolute top-4 right-4 p-3 rounded-full bg-white/95 hover:bg-white hover:scale-110 transition-all duration-300 shadow-depth-md backdrop-blur-sm"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-brand-brown-dark" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
          </button>

          {/* Image Navigation */}
          {vehicle.photos.length > 1 && (
            <>
              <button
                onClick={prevImage}
                className="absolute left-3 top-1/2 -translate-y-1/2 p-3 rounded-full bg-white/95 hover:bg-white hover:scale-110 shadow-depth-md backdrop-blur-sm transition-all duration-300 opacity-100 md:opacity-0 md:group-hover:opacity-100"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-brand-brown-dark" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <button
                onClick={nextImage}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-3 rounded-full bg-white/95 hover:bg-white hover:scale-110 shadow-depth-md backdrop-blur-sm transition-all duration-300 opacity-100 md:opacity-0 md:group-hover:opacity-100"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-brand-brown-dark" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </>
          )}

          {/* Image Dots */}
          {vehicle.photos.length > 1 && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex space-x-2 backdrop-blur-sm bg-black/20 px-3 py-2 rounded-full">
              {vehicle.photos.map((_, index) => (
                <div
                  key={index}
                  className={`h-2 rounded-full transition-all duration-300 ${
                    index === currentImageIndex
                      ? 'w-8 bg-white shadow-md'
                      : 'w-2 bg-white/60'
                  }`}
                />
              ))}
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 flex flex-col p-6 bg-white">
          <div className="flex items-start justify-between mb-3">
            <div className="flex-1">
              <h3 className="text-xl font-extrabold text-[#4a3626] mb-1.5 leading-tight">{vehicle.location}</h3>
              <p className="text-lg font-medium text-[#6b5742] mb-1">{vehicle.title}</p>
              <p className="text-base text-[#8b6f47]">{vehicle.type} • {vehicle.capacity} guests</p>
            </div>
            <div className="flex items-center gap-1.5 ml-3 bg-[#8b6f47]/15 px-3 py-2 rounded-xl shadow-depth-sm">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-[#d4a574]" viewBox="0 0 20 20" fill="currentColor">
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
              <span className="text-base font-bold text-[#4a3626]">
                {typeof vehicle.rating === 'number' ? vehicle.rating.toFixed(1) : '0.0'}
              </span>
            </div>
          </div>

          <div className="pt-4 mt-auto border-t-2 border-[#e8d5c4]">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-[#4a3626]">AED {vehicle.pricePerDay}</span>
              <span className="text-lg font-medium text-[#6b5742]">/ night</span>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
};

export default VehicleCard;
