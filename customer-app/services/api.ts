import supabase from '../configs/supabase';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || 'http://localhost:3000/api';

interface CreatePaymentIntentParams {
  amount: number;
  customerEmail: string;
  service: string;
  date: string;
  address: string;
}

interface CreateBookingParams {
  paymentIntentId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  vehicle: any;
  service: string;
  servicePrice: number;
  date: string;
  time: string;
  address: string;
  location?: { lat: number; lng: number };
}

export const api = {
  async createPaymentIntent(params: CreatePaymentIntentParams) {
    const { data: { session } } = await supabase.auth.getSession();
    
    const response = await fetch(`${API_BASE_URL}/payment-intent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(session?.access_token && {
          'Authorization': `Bearer ${session.access_token}`,
        }),
      },
      body: JSON.stringify(params),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to create payment intent');
    }

    return response.json();
  },

  async createBooking(params: CreateBookingParams) {
    const { data: { session } } = await supabase.auth.getSession();
    
    const response = await fetch(`${API_BASE_URL}/bookings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(session?.access_token && {
          'Authorization': `Bearer ${session.access_token}`,
        }),
      },
      body: JSON.stringify(params),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to create booking');
    }

    return response.json();
  },
};
