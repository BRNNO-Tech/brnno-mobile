import { create } from 'zustand';

interface Vehicle {
  id?: string;
  make: string;
  model: string;
  year: string;
  color: string;
  licensePlate?: string;
}

interface SavedAddress {
  id?: string;
  label: string; // "Home", "Work", etc.
  address: string;
}

interface BookingState {
  // Customer info
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  
  // Service info
  selectedService: string;
  servicePrice: number;
  
  // Schedule info
  selectedDate: string | null;
  selectedTime: string | null;
  
  // Location info
  address: string;
  location: { latitude: number; longitude: number; address: string } | null;
  
  // Vehicle info
  vehicle: Vehicle | null;
  
  // Methods
  setCustomerInfo: (name: string, email: string, phone: string) => void;
  setService: (service: string, price: number) => void;
  setSchedule: (date: string, time: string) => void;
  setLocation: (location: { latitude: number; longitude: number; address: string }) => void;
  setAddress: (address: string) => void;
  setVehicle: (vehicle: Vehicle) => void;
  resetBooking: () => void;
}

export const useBookingStore = create<BookingState>((set) => ({
  // Initial state
  customerName: '',
  customerEmail: '',
  customerPhone: '',
  selectedService: '',
  servicePrice: 0,
  selectedDate: null,
  selectedTime: null,
  address: '',
  location: null,
  vehicle: null,
  
  // Actions
  setCustomerInfo: (name, email, phone) => 
    set({ customerName: name, customerEmail: email, customerPhone: phone }),
  
  setService: (service, price) => 
    set({ selectedService: service, servicePrice: price }),
  
  setSchedule: (date, time) => 
    set({ selectedDate: date, selectedTime: time }),
  
  setLocation: (location) => 
    set({ location, address: location.address }),
  
  setAddress: (address) => 
    set({ address }),
  
  setVehicle: (vehicle) => 
    set({ vehicle }),
  
  resetBooking: () => 
    set({
      customerName: '',
      customerEmail: '',
      customerPhone: '',
      selectedService: '',
      servicePrice: 0,
      selectedDate: null,
      selectedTime: null,
      address: '',
      location: null,
      vehicle: null,
    }),
}));

