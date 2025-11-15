import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import GooglePlacesAutocomplete from './GooglePlacesAutocomplete';

interface User {
  _id: string;
  name: string;
  email: string;
}

interface AdminAddVehicleFormProps {
  hosts: User[];
  onSuccess: () => void;
}

const AdminAddVehicleForm: React.FC<AdminAddVehicleFormProps> = ({ hosts, onSuccess }) => {
  const { getIdToken } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const [formData, setFormData] = useState({
    hostId: '',
    title: '',
    description: '',
    type: 'Camper Van',
    year: new Date().getFullYear(),
    make: '',
    model: '',
    length: 0,
    sleeps: 2,
    price: 100,
    address: '',
    city: '',
    state: '',
    country: '',
    zipCode: '',
    lat: 0,
    lng: 0,
    formattedAddress: '',
    images: '', // Comma-separated URLs
    amenities: '', // Comma-separated amenities
    rules: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'number' ? Number(value) : value,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const token = await getIdToken();
      if (!token) {
        throw new Error('Not authenticated. Please sign in again.');
      }

      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5001';

      const vehicleData = {
        ...formData,
        images: formData.images.split(',').map(url => url.trim()).filter(url => url),
        amenities: formData.amenities.split(',').map(item => item.trim()).filter(item => item),
        location: {
          address: formData.address,
          city: formData.city,
          state: formData.state,
          country: formData.country,
          zipCode: formData.zipCode,
          coordinates: {
            lat: formData.lat,
            lng: formData.lng,
          }
        },
        // Admin-created vehicles are auto-approved
        approvalStatus: 'approved',
        approvedBy: 'Admin', // This should be the admin's user ID
        approvedAt: new Date(),
      };

      const response = await fetch(`${apiUrl}/api/admin/vehicles`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(vehicleData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create vehicle');
      }

      setSuccess(true);
      onSuccess();
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="text-center p-8 bg-green-50 rounded-lg">
        <h3 className="text-2xl font-bold text-green-700">✅ Vehicle Created Successfully!</h3>
        <p className="text-gray-600 mt-2">The new listing is now live.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 bg-white p-8 rounded-2xl shadow-lg">
      <h2 className="text-2xl font-bold text-brand-charcoal mb-4">Add New Vehicle Listing</h2>
      
      {error && <p className="text-red-500 bg-red-100 p-3 rounded-lg">{error}</p>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Host */}
        <div>
          <label htmlFor="hostId" className="block text-sm font-medium text-gray-700">Host</label>
          <select
            id="hostId"
            name="hostId"
            value={formData.hostId}
            onChange={handleChange}
            required
            className="mt-1 block w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm"
          >
            <option value="">Select a Host</option>
            {hosts.map(host => (
              <option key={host._id} value={host._id}>{host.name} ({host.email})</option>
            ))}
          </select>
        </div>

        {/* Title */}
        <div>
          <label htmlFor="title" className="block text-sm font-medium text-gray-700">Title</label>
          <input type="text" name="title" id="title" value={formData.title} onChange={handleChange} required className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm" />
        </div>

        {/* Type */}
        <div>
          <label htmlFor="type" className="block text-sm font-medium text-gray-700">Type</label>
          <select name="type" id="type" value={formData.type} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm">
            {['Class A', 'Class B', 'Class C', 'Travel Trailer', 'Fifth Wheel', 'Camper Van', 'Toy Hauler', 'Pop-up Camper'].map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>

        {/* Year */}
        <div>
          <label htmlFor="year" className="block text-sm font-medium text-gray-700">Year</label>
          <input type="number" name="year" id="year" value={formData.year} onChange={handleChange} required className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm" />
        </div>

        {/* Make */}
        <div>
          <label htmlFor="make" className="block text-sm font-medium text-gray-700">Make</label>
          <input type="text" name="make" id="make" value={formData.make} onChange={handleChange} required className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm" />
        </div>

        {/* Model */}
        <div>
          <label htmlFor="model" className="block text-sm font-medium text-gray-700">Model</label>
          <input type="text" name="model" id="model" value={formData.model} onChange={handleChange} required className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm" />
        </div>

        {/* Length */}
        <div>
          <label htmlFor="length" className="block text-sm font-medium text-gray-700">Length (ft)</label>
          <input type="number" name="length" id="length" value={formData.length} onChange={handleChange} required className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm" />
        </div>

        {/* Sleeps */}
        <div>
          <label htmlFor="sleeps" className="block text-sm font-medium text-gray-700">Sleeps</label>
          <input type="number" name="sleeps" id="sleeps" value={formData.sleeps} onChange={handleChange} required className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm" />
        </div>

        {/* Price */}
        <div>
          <label htmlFor="price" className="block text-sm font-medium text-gray-700">Price per night (AED)</label>
          <input type="number" name="price" id="price" value={formData.price} onChange={handleChange} required className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm" />
        </div>
      </div>

      {/* Description */}
      <div>
        <label htmlFor="description" className="block text-sm font-medium text-gray-700">Description</label>
        <textarea name="description" id="description" value={formData.description} onChange={handleChange} rows={4} required className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"></textarea>
      </div>

      <hr />

      <h3 className="text-xl font-black text-[#4a3626] mb-4 flex items-center gap-2">
        <span>📍</span> Location (Verified by Google Maps)
      </h3>
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-bold text-[#8b6f47] mb-2">
            Search for location on Google Maps *
          </label>
          <GooglePlacesAutocomplete
            initialValue={formData.formattedAddress}
            placeholder="Start typing address, city, or landmark..."
            onPlaceSelected={(place) => {
              setFormData({
                ...formData,
                address: place.address,
                city: place.city,
                state: place.state,
                country: place.country,
                zipCode: place.zipCode,
                lat: place.lat,
                lng: place.lng,
                formattedAddress: place.formattedAddress,
              });
            }}
          />
          <p className="text-xs text-[#8b6f47] mt-2">
            ✓ Type to search real locations verified by Google Maps
          </p>
        </div>

        {formData.city && (
          <div className="bg-[#f5ebe0] border-2 border-[#8b6f47] rounded-xl p-4">
            <p className="text-sm font-bold text-[#4a3626] mb-2">📌 Selected Location:</p>
            <p className="text-sm text-[#6b5742]">{formData.formattedAddress}</p>
            <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
              <div><span className="font-bold">City:</span> {formData.city}</div>
              <div><span className="font-bold">State:</span> {formData.state}</div>
              <div><span className="font-bold">Country:</span> {formData.country}</div>
              <div><span className="font-bold">Coordinates:</span> {formData.lat.toFixed(4)}, {formData.lng.toFixed(4)}</div>
            </div>
          </div>
        )}
      </div>

      <hr />

      <h3 className="text-lg font-medium text-gray-900">Details</h3>
      <div>
        <label htmlFor="images" className="block text-sm font-medium text-gray-700">Image URLs (comma-separated)</label>
        <textarea name="images" id="images" value={formData.images} onChange={handleChange} rows={3} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"></textarea>
      </div>
      <div>
        <label htmlFor="amenities" className="block text-sm font-medium text-gray-700">Amenities (comma-separated)</label>
        <input type="text" name="amenities" id="amenities" value={formData.amenities} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm" />
      </div>
      <div>
        <label htmlFor="rules" className="block text-sm font-medium text-gray-700">Rules</label>
        <textarea name="rules" id="rules" value={formData.rules} onChange={handleChange} rows={2} className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm"></textarea>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={loading}
          className="inline-flex justify-center py-3 px-6 border border-transparent shadow-sm text-base font-medium rounded-md text-white bg-brand-teal hover:bg-brand-teal-dark focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50"
        >
          {loading ? 'Creating...' : 'Create Vehicle'}
        </button>
      </div>
    </form>
  );
};

export default AdminAddVehicleForm;
