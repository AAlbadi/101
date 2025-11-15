
import type { User, Vehicle, Review, Booking } from '../types';
import { VehicleType, BookingStatus } from '../types';

export const mockUsers: User[] = [
  { id: 'user1', name: 'Abdullah Al-Farsi', avatarUrl: 'https://i.pravatar.cc/150?u=user1', isVerified: true, isSuperhost: true, rating: 4.9, reviewCount: 34 },
  { id: 'user2', name: 'Fatima Al-Marzooqi', avatarUrl: 'https://i.pravatar.cc/150?u=user2', isVerified: true, rating: 4.7, reviewCount: 12 },
  { id: 'user3', name: 'Mohammed Khan', avatarUrl: 'https://i.pravatar.cc/150?u=user3', isVerified: false, rating: 4.5, reviewCount: 5 },
  { id: 'user4', name: 'Noor Al-Balushi', avatarUrl: 'https://i.pravatar.cc/150?u=user4', isVerified: true, rating: 4.8, reviewCount: 21 },
];

export const mockVehicles: Vehicle[] = [
  {
    id: 'rv1',
    hostId: 'user1',
    title: 'Luxury Desert Explorer RV',
    type: VehicleType.RV,
    pricePerDay: 850,
    location: 'Dubai, UAE',
    coordinates: { lat: 25.2048, lng: 55.2708 },
    rating: 4.9,
    reviewCount: 28,
    photos: ['https://picsum.photos/seed/rv1-1/1024/768', 'https://picsum.photos/seed/rv1-2/1024/768', 'https://picsum.photos/seed/rv1-3/1024/768'],
    capacity: 4,
    features: ['Air Conditioning', 'Shower', 'Full Kitchen', 'Solar Panels'],
    description: 'Experience the desert in ultimate comfort. This fully-equipped RV has everything you need for a memorable adventure, from a powerful AC to a stargazing sunroof.',
    addons: [{name: 'Camping Chairs', price: 50, icon: 'chair'}, {name: 'Portable Generator', price: 150, icon: 'generator'}],
    withDriver: false,
    deliveryAvailable: true,
  },
  {
    id: 'camper2',
    hostId: 'user2',
    title: 'Cozy Jebel Shams Campervan',
    type: VehicleType.Camper,
    pricePerDay: 450,
    location: 'Muscat, Oman',
    coordinates: { lat: 23.5880, lng: 58.3829 },
    rating: 4.8,
    reviewCount: 15,
    photos: ['https://picsum.photos/seed/camper2-1/1024/768', 'https://picsum.photos/seed/camper2-2/1024/768'],
    capacity: 2,
    features: ['Air Conditioning', 'Kitchenette', 'Awning'],
    description: 'Perfect for couples. Easy to drive and park, this campervan is your ticket to the stunning mountains of Oman. Compact but clever design with all essentials.',
    addons: [{name: 'BBQ Set', price: 75, icon: 'bbq'}, {name: 'Rooftop Tent', price: 120, icon: 'tent'}],
    withDriver: true,
    deliveryAvailable: true,
  },
  {
    id: 'trailer3',
    hostId: 'user1',
    title: 'Family Adventure Trailer',
    type: VehicleType.Trailer,
    pricePerDay: 300,
    location: 'Abu Dhabi, UAE',
    coordinates: { lat: 24.4539, lng: 54.3773 },
    rating: 4.7,
    reviewCount: 22,
    photos: ['https://picsum.photos/seed/trailer3-1/1024/768', 'https://picsum.photos/seed/trailer3-2/1024/768'],
    capacity: 5,
    features: ['Bunk Beds', 'Outdoor Shower', 'Basic Kitchen'],
    description: 'Hitch up and go! This lightweight trailer is ideal for families looking for a flexible camping setup. Sleeps 5 comfortably and has a great outdoor living space.',
    addons: [],
    withDriver: false,
    deliveryAvailable: false,
  },
  {
    id: 'rv4',
    hostId: 'user4',
    title: 'Modern Off-Grid Van',
    type: VehicleType.Camper,
    pricePerDay: 600,
    location: 'Riyadh, KSA',
    coordinates: { lat: 24.7136, lng: 46.6753 },
    rating: 4.9,
    reviewCount: 18,
    photos: ['https://picsum.photos/seed/rv4-1/1024/768', 'https://picsum.photos/seed/rv4-2/1024/768', 'https://picsum.photos/seed/rv4-3/1024/768'],
    capacity: 2,
    features: ['Air Conditioning', 'Indoor Shower', 'Wi-Fi Hotspot', 'Solar Panels'],
    description: 'The digital nomad\'s dream. This modern campervan is equipped with solar power and a reliable internet connection, allowing you to work from the most beautiful remote locations.',
    addons: [{name: 'Camping Chairs', price: 50, icon: 'chair'}],
    withDriver: true,
    deliveryAvailable: true,
  }
];

export const mockReviews: Review[] = [
  { id: 'rev1', bookingId: 'book1', authorId: 'user3', rating: 5, comment: "Abdullah was an amazing host! The RV was spotless and better than the pictures. He gave us great tips for camping spots near Liwa. Will definitely book again!", date: '2023-10-15' },
  { id: 'rev2', bookingId: 'book2', authorId: 'user4', rating: 4, comment: "The campervan was perfect for our trip to Jebel Shams. Fatima was very helpful and responsive. The van is a bit small, but it has everything you need.", date: '2023-11-02' },
];

export const mockBookings: Booking[] = [
    { id: 'booking1', renterId: 'user4', hostId: 'user1', vehicleId: 'rv1', startDate: '2024-04-10', endDate: '2024-04-14', totalPrice: 3400, status: BookingStatus.Completed },
    { id: 'booking2', renterId: 'user3', hostId: 'user1', vehicleId: 'rv1', startDate: '2024-05-01', endDate: '2024-05-05', totalPrice: 3400, status: BookingStatus.Confirmed },
    { id: 'booking3', renterId: 'user2', hostId: 'user1', vehicleId: 'trailer3', startDate: '2024-05-20', endDate: '2024-05-23', totalPrice: 900, status: BookingStatus.Pending },
    { id: 'booking4', renterId: 'user1', hostId: 'user2', vehicleId: 'camper2', startDate: '2024-04-15', endDate: '2024-04-18', totalPrice: 1350, status: BookingStatus.Completed },
];
