
import React, { useState, useEffect } from 'react';
import type { Vehicle, Addon } from '../types';
import { ICONS } from '../constants';
import Icon from './Icon';

interface BookingFormProps {
  vehicle: Vehicle;
}

const BookingForm: React.FC<BookingFormProps> = ({ vehicle }) => {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedAddons, setSelectedAddons] = useState<Addon[]>([]);
  const [totalPrice, setTotalPrice] = useState(0);
  const [days, setDays] = useState(0);

  useEffect(() => {
    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      if (end > start) {
        const timeDiff = end.getTime() - start.getTime();
        const dayCount = Math.ceil(timeDiff / (1000 * 3600 * 24));
        setDays(dayCount);
        
        const addonsPrice = selectedAddons.reduce((sum, addon) => sum + addon.price, 0);
        setTotalPrice(dayCount * vehicle.pricePerDay + addonsPrice);
      } else {
        setDays(0);
        setTotalPrice(0);
      }
    } else {
      setDays(0);
      setTotalPrice(0);
    }
  }, [startDate, endDate, selectedAddons, vehicle.pricePerDay]);

  const handleAddonToggle = (addon: Addon) => {
    setSelectedAddons(prev => 
      prev.some(a => a.name === addon.name) 
      ? prev.filter(a => a.name !== addon.name)
      : [...prev, addon]
    );
  };
  
  const handleBooking = () => {
    if(!startDate || !endDate || days <= 0){
        alert("Please select valid dates.");
        return;
    }
    alert(`Booking requested for ${days} days. Total: AED ${totalPrice}. The host will review your request.`);
  }

  return (
    <div className="sticky top-24 p-6 border rounded-xl shadow-lg bg-white">
      <div className="text-2xl font-semibold">
        AED {vehicle.pricePerDay} <span className="text-base font-normal text-gray-500">/ day</span>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 border rounded-lg p-2">
        <div>
          <label htmlFor="start-date" className="block text-xs font-semibold text-gray-500">CHECK-IN</label>
          <input type="date" id="start-date" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-full text-sm border-0 focus:ring-0 p-1"/>
        </div>
        <div className="border-l">
          <label htmlFor="end-date" className="block text-xs font-semibold text-gray-500 pl-2">CHECK-OUT</label>
          <input type="date" id="end-date" value={endDate} onChange={e => setEndDate(e.target.value)} className="w-full text-sm border-0 focus:ring-0 p-1"/>
        </div>
      </div>
      
      {vehicle.addons.length > 0 && (
        <div className="mt-4">
          <h4 className="font-semibold">Add-ons</h4>
          <div className="mt-2 space-y-2">
            {vehicle.addons.map(addon => (
              <label key={addon.name} className="flex items-center justify-between cursor-pointer">
                <div className="flex items-center">
                  <Icon svg={ICONS[addon.icon] || ICONS.check} className="w-5 h-5 mr-2 text-gray-600"/>
                  <span>{addon.name}</span>
                </div>
                <div className="flex items-center">
                  <span className="text-sm mr-2">AED {addon.price}</span>
                  <input type="checkbox" onChange={() => handleAddonToggle(addon)} className="rounded text-brand-terracotta focus:ring-brand-terracotta"/>
                </div>
              </label>
            ))}
          </div>
        </div>
      )}

      <button onClick={handleBooking} className="mt-6 w-full bg-brand-terracotta text-white font-bold py-3 rounded-lg hover:bg-amber-700 transition duration-300">
        Request to Book
      </button>

      {days > 0 && (
        <div className="mt-4 text-sm space-y-2">
          <div className="flex justify-between">
            <span className="text-gray-600">AED {vehicle.pricePerDay} x {days} days</span>
            <span>AED {vehicle.pricePerDay * days}</span>
          </div>
          {selectedAddons.map(addon => (
             <div key={addon.name} className="flex justify-between">
                <span className="text-gray-600">{addon.name}</span>
                <span>AED {addon.price}</span>
             </div>
          ))}
          <div className="flex justify-between">
            <span className="text-gray-600">Service fee</span>
            <span>AED {Math.round(totalPrice * 0.15)}</span>
          </div>
          <div className="border-t pt-2 mt-2 flex justify-between font-bold">
            <span>Total</span>
            <span>AED {totalPrice + Math.round(totalPrice * 0.15)}</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default BookingForm;
