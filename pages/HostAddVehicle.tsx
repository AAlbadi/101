import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { useNavigate } from 'react-router-dom';
import GooglePlacesAutocomplete from '../components/GooglePlacesAutocomplete';
import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import firebaseApp from '../firebase-config';

const storage = getStorage(firebaseApp);

const HostAddVehicle: React.FC = () => {
  const { getIdToken } = useAuth();
  const { t, dir } = useI18n();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [formData, setFormData] = useState({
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
    images: [] as string[],
    amenities: '',
    rules: '',
  });

  const vehicleTypes = [
    'Class A',
    'Class B',
    'Class C',
    'Travel Trailer',
    'Fifth Wheel',
    'Camper Van',
    'Toy Hauler',
    'Pop-up Camper'
  ];

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'number' ? Number(value) : value,
    });
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadingPhotos(true);
    setUploadProgress(0);
    setError('');

    try {
      const uploadedUrls: string[] = [];
      const totalFiles = files.length;

      for (let i = 0; i < files.length; i++) {
        const file = files[i];

        // Create a unique filename
        const timestamp = Date.now();
        const randomString = Math.random().toString(36).substring(7);
        const filename = `vehicles/${timestamp}_${randomString}_${file.name}`;

        // Upload to Firebase Storage
        const storageRef = ref(storage, filename);
        await uploadBytes(storageRef, file);

        // Get download URL
        const downloadURL = await getDownloadURL(storageRef);
        uploadedUrls.push(downloadURL);

        // Update progress
        setUploadProgress(Math.round(((i + 1) / totalFiles) * 100));
      }

      setFormData({
        ...formData,
        images: [...formData.images, ...uploadedUrls],
      });

      setUploadingPhotos(false);
      setUploadProgress(0);
    } catch (err: any) {
      console.error('Upload error:', err);
      setError('Failed to upload photos. Please try again.');
      setUploadingPhotos(false);
      setUploadProgress(0);
    }
  };

  const removePhoto = (index: number) => {
    setFormData({
      ...formData,
      images: formData.images.filter((_, i) => i !== index),
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // Validation
    if (!formData.city || !formData.lat || !formData.lng) {
      setError('Please select a location using Google Maps');
      setLoading(false);
      return;
    }

    if (formData.images.length === 0) {
      setError('Please upload at least one photo');
      setLoading(false);
      return;
    }

    try {
      const token = await getIdToken();
      if (!token) {
        throw new Error('Not authenticated. Please sign in again.');
      }

      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5001';

      const vehicleData = {
        title: formData.title,
        description: formData.description,
        type: formData.type,
        year: formData.year,
        make: formData.make,
        model: formData.model,
        length: formData.length,
        sleeps: formData.sleeps,
        price: formData.price,
        location: {
          address: formData.address,
          city: formData.city,
          state: formData.state,
          country: formData.country,
          zipCode: formData.zipCode,
          formattedAddress: formData.formattedAddress,
          coordinates: {
            lat: formData.lat,
            lng: formData.lng,
          }
        },
        images: formData.images,
        amenities: formData.amenities.split(',').map(item => item.trim()).filter(item => item),
        rules: formData.rules,
      };

      const response = await fetch(`${apiUrl}/api/vehicles`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(vehicleData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create vehicle listing');
      }

      // Success! Navigate to host dashboard
      navigate('/host/dashboard');
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f5ebe0] via-[#e8d5c4] to-[#d5b9a5] py-12" dir={dir}>
      <div className="container mx-auto px-4 max-w-4xl">
        <div className="mb-8">
          <button
            onClick={() => navigate('/host/dashboard')}
            className="text-[#8b6f47] hover:text-[#4a3626] font-bold flex items-center gap-2 mb-4"
          >
            ← {t('back') || 'Back to Dashboard'}
          </button>
          <h1 className="text-4xl font-black text-[#4a3626] mb-2">
            🚐 {t('listYourVehicle') || 'List Your RV/Camper'}
          </h1>
          <p className="text-[#8b6f47] text-lg">
            {t('fillDetailsBelow') || 'Fill in the details below to start earning'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8 bg-white p-8 rounded-3xl shadow-depth-xl border-2 border-[#d5b9a5]">
          {error && (
            <div className="bg-red-50 border-2 border-red-400 text-red-700 p-4 rounded-xl font-bold">
              ⚠️ {error}
            </div>
          )}

          {/* Basic Information */}
          <section>
            <h2 className="text-2xl font-black text-[#4a3626] mb-4 flex items-center gap-2">
              <span>📝</span> {t('basicInfo') || 'Basic Information'}
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="md:col-span-2">
                <label htmlFor="title" className="block text-sm font-bold text-[#8b6f47] mb-2">
                  {t('title') || 'Title'} *
                </label>
                <input
                  type="text"
                  id="title"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  required
                  placeholder={t('exampleTitle') || 'e.g., Luxury Class A RV - Perfect for Family Adventures'}
                  className="w-full px-4 py-3 border-2 border-[#d5b9a5] rounded-lg text-base font-bold text-[#4a3626] focus:outline-none focus:ring-2 focus:ring-[#8b6f47]"
                />
              </div>

              <div>
                <label htmlFor="type" className="block text-sm font-bold text-[#8b6f47] mb-2">
                  {t('vehicleType') || 'Vehicle Type'} *
                </label>
                <select
                  id="type"
                  name="type"
                  value={formData.type}
                  onChange={handleChange}
                  className="w-full px-4 py-3 border-2 border-[#d5b9a5] rounded-lg text-base font-bold text-[#4a3626] focus:outline-none focus:ring-2 focus:ring-[#8b6f47]"
                >
                  {vehicleTypes.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="year" className="block text-sm font-bold text-[#8b6f47] mb-2">
                  {t('year') || 'Year'} *
                </label>
                <input
                  type="number"
                  id="year"
                  name="year"
                  value={formData.year}
                  onChange={handleChange}
                  required
                  min={1950}
                  max={new Date().getFullYear() + 1}
                  className="w-full px-4 py-3 border-2 border-[#d5b9a5] rounded-lg text-base font-bold text-[#4a3626] focus:outline-none focus:ring-2 focus:ring-[#8b6f47]"
                />
              </div>

              <div>
                <label htmlFor="make" className="block text-sm font-bold text-[#8b6f47] mb-2">
                  {t('make') || 'Make'} *
                </label>
                <input
                  type="text"
                  id="make"
                  name="make"
                  value={formData.make}
                  onChange={handleChange}
                  required
                  placeholder={t('exampleMake') || 'e.g., Ford, Mercedes, Winnebago'}
                  className="w-full px-4 py-3 border-2 border-[#d5b9a5] rounded-lg text-base font-bold text-[#4a3626] focus:outline-none focus:ring-2 focus:ring-[#8b6f47]"
                />
              </div>

              <div>
                <label htmlFor="model" className="block text-sm font-bold text-[#8b6f47] mb-2">
                  {t('model') || 'Model'} *
                </label>
                <input
                  type="text"
                  id="model"
                  name="model"
                  value={formData.model}
                  onChange={handleChange}
                  required
                  placeholder={t('exampleModel') || 'e.g., Transit, Sprinter, Vista'}
                  className="w-full px-4 py-3 border-2 border-[#d5b9a5] rounded-lg text-base font-bold text-[#4a3626] focus:outline-none focus:ring-2 focus:ring-[#8b6f47]"
                />
              </div>

              <div>
                <label htmlFor="length" className="block text-sm font-bold text-[#8b6f47] mb-2">
                  {t('length') || 'Length (feet)'} *
                </label>
                <input
                  type="number"
                  id="length"
                  name="length"
                  value={formData.length}
                  onChange={handleChange}
                  required
                  min={10}
                  max={50}
                  className="w-full px-4 py-3 border-2 border-[#d5b9a5] rounded-lg text-base font-bold text-[#4a3626] focus:outline-none focus:ring-2 focus:ring-[#8b6f47]"
                />
              </div>

              <div>
                <label htmlFor="sleeps" className="block text-sm font-bold text-[#8b6f47] mb-2">
                  {t('sleeps') || 'Sleeps'} *
                </label>
                <input
                  type="number"
                  id="sleeps"
                  name="sleeps"
                  value={formData.sleeps}
                  onChange={handleChange}
                  required
                  min={1}
                  max={12}
                  className="w-full px-4 py-3 border-2 border-[#d5b9a5] rounded-lg text-base font-bold text-[#4a3626] focus:outline-none focus:ring-2 focus:ring-[#8b6f47]"
                />
              </div>

              <div>
                <label htmlFor="price" className="block text-sm font-bold text-[#8b6f47] mb-2">
                  {t('pricePerNight') || 'Price per Night (AED)'} *
                </label>
                <input
                  type="number"
                  id="price"
                  name="price"
                  value={formData.price}
                  onChange={handleChange}
                  required
                  min={50}
                  max={5000}
                  className="w-full px-4 py-3 border-2 border-[#d5b9a5] rounded-lg text-base font-bold text-[#4a3626] focus:outline-none focus:ring-2 focus:ring-[#8b6f47]"
                />
              </div>

              <div className="md:col-span-2">
                <label htmlFor="description" className="block text-sm font-bold text-[#8b6f47] mb-2">
                  {t('description') || 'Description'} *
                </label>
                <textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  required
                  rows={5}
                  placeholder={t('descriptionPlaceholder') || 'Describe your vehicle, highlight its best features, and what makes it special...'}
                  className="w-full px-4 py-3 border-2 border-[#d5b9a5] rounded-lg text-base font-bold text-[#4a3626] focus:outline-none focus:ring-2 focus:ring-[#8b6f47]"
                />
              </div>
            </div>
          </section>

          {/* Location */}
          <section>
            <h2 className="text-2xl font-black text-[#4a3626] mb-4 flex items-center gap-2">
              <span>📍</span> {t('location') || 'Location'}
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-[#8b6f47] mb-2">
                  {t('searchLocation') || 'Search for location on Google Maps'} *
                </label>
                <GooglePlacesAutocomplete
                  initialValue={formData.formattedAddress}
                  placeholder={t('startTypingAddress') || 'Start typing address, city, or landmark...'}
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
                  ✓ {t('typeToSearch') || 'Type to search real locations verified by Google Maps'}
                </p>
              </div>

              {formData.city && (
                <div className="bg-[#f5ebe0] border-2 border-[#8b6f47] rounded-xl p-4">
                  <p className="text-sm font-bold text-[#4a3626] mb-2">
                    📌 {t('selectedLocation') || 'Selected Location'}:
                  </p>
                  <p className="text-sm text-[#6b5742] mb-3">{formData.formattedAddress}</p>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div><span className="font-bold">{t('city') || 'City'}:</span> {formData.city}</div>
                    <div><span className="font-bold">{t('state') || 'State'}:</span> {formData.state}</div>
                    <div><span className="font-bold">{t('country') || 'Country'}:</span> {formData.country}</div>
                    <div><span className="font-bold">{t('coordinates') || 'Coordinates'}:</span> {formData.lat.toFixed(4)}, {formData.lng.toFixed(4)}</div>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Photos */}
          <section>
            <h2 className="text-2xl font-black text-[#4a3626] mb-4 flex items-center gap-2">
              <span>📸</span> {t('photos') || 'Photos'}
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-[#8b6f47] mb-2">
                  {t('uploadPhotos') || 'Upload Photos'} * ({t('min1Photo') || 'Minimum 1 photo required'})
                </label>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handlePhotoUpload}
                  disabled={uploadingPhotos}
                  className="w-full px-4 py-3 border-2 border-[#d5b9a5] rounded-lg text-base font-bold text-[#4a3626] focus:outline-none focus:ring-2 focus:ring-[#8b6f47] file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-[#8b6f47] file:text-white file:font-bold hover:file:bg-[#6b5742] file:cursor-pointer"
                />
                {uploadingPhotos && (
                  <div className="mt-2">
                    <div className="bg-[#d5b9a5] rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-[#8b6f47] h-full transition-all duration-300"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                    <p className="text-sm text-[#8b6f47] mt-1">
                      {t('uploading') || 'Uploading'}: {uploadProgress}%
                    </p>
                  </div>
                )}
              </div>

              {formData.images.length > 0 && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {formData.images.map((url, index) => (
                    <div key={index} className="relative group">
                      <img
                        src={url}
                        alt={`Vehicle photo ${index + 1}`}
                        className="w-full h-32 object-cover rounded-lg border-2 border-[#d5b9a5]"
                      />
                      <button
                        type="button"
                        onClick={() => removePhoto(index)}
                        className="absolute top-2 right-2 bg-red-500 text-white rounded-full w-8 h-8 flex items-center justify-center font-bold opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        ×
                      </button>
                      {index === 0 && (
                        <div className="absolute bottom-2 left-2 bg-[#8b6f47] text-white px-2 py-1 rounded text-xs font-bold">
                          {t('coverPhoto') || 'Cover Photo'}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Additional Details */}
          <section>
            <h2 className="text-2xl font-black text-[#4a3626] mb-4 flex items-center gap-2">
              <span>✨</span> {t('additionalDetails') || 'Additional Details'}
            </h2>

            <div className="space-y-4">
              <div>
                <label htmlFor="amenities" className="block text-sm font-bold text-[#8b6f47] mb-2">
                  {t('amenities') || 'Amenities'} ({t('commaSeparated') || 'comma-separated'})
                </label>
                <input
                  type="text"
                  id="amenities"
                  name="amenities"
                  value={formData.amenities}
                  onChange={handleChange}
                  placeholder={t('amenitiesPlaceholder') || 'e.g., WiFi, Kitchen, Bathroom, Air Conditioning, Solar Panels'}
                  className="w-full px-4 py-3 border-2 border-[#d5b9a5] rounded-lg text-base font-bold text-[#4a3626] focus:outline-none focus:ring-2 focus:ring-[#8b6f47]"
                />
              </div>

              <div>
                <label htmlFor="rules" className="block text-sm font-bold text-[#8b6f47] mb-2">
                  {t('rules') || 'House Rules'}
                </label>
                <textarea
                  id="rules"
                  name="rules"
                  value={formData.rules}
                  onChange={handleChange}
                  rows={3}
                  placeholder={t('rulesPlaceholder') || 'e.g., No smoking, No pets, Return with full tank...'}
                  className="w-full px-4 py-3 border-2 border-[#d5b9a5] rounded-lg text-base font-bold text-[#4a3626] focus:outline-none focus:ring-2 focus:ring-[#8b6f47]"
                />
              </div>
            </div>
          </section>

          {/* Submit */}
          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => navigate('/host/dashboard')}
              className="flex-1 px-8 py-4 bg-white border-2 border-[#d5b9a5] text-[#8b6f47] rounded-xl hover:bg-[#f5ebe0] transition-all duration-300 font-black text-lg"
            >
              {t('cancel') || 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={loading || uploadingPhotos}
              className="flex-1 px-8 py-4 bg-gradient-to-r from-[#8b6f47] to-[#6b5742] text-white rounded-xl hover:shadow-depth-xl transition-all duration-300 font-black text-lg shadow-depth-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (t('listing') || 'Listing...') : (t('listVehicle') || 'List Vehicle')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default HostAddVehicle;
