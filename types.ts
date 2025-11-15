
export enum VehicleType {
  RV = 'RV',
  Camper = 'Camper',
  Trailer = 'Trailer',
}

export enum BookingStatus {
  Pending = 'Pending',
  Confirmed = 'Confirmed',
  Completed = 'Completed',
  Cancelled = 'Cancelled',
}

export interface User {
  id: string;
  name: string;
  avatarUrl: string;
  isVerified: boolean;
  isSuperhost?: boolean;
  rating: number;
  reviewCount: number;
}

export interface Addon {
    name: string;
    price: number;
    icon: string;
}

export interface Vehicle {
  id: string;
  hostId: string;
  title: string;
  type: VehicleType;
  pricePerDay: number;
  location: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  rating: number;
  reviewCount: number;
  photos: string[];
  capacity: number;
  features: string[];
  description: string;
  addons: Addon[];
  withDriver: boolean;
  deliveryAvailable: boolean;
}

export interface Review {
  id: string;
  bookingId: string;
  authorId: string;
  rating: number;
  comment: string;
  date: string;
}

export interface Booking {
  id: string;
  renterId: string;
  hostId: string;
  vehicleId: string;
  startDate: string;
  endDate: string;
  totalPrice: number;
  status: BookingStatus;
}
