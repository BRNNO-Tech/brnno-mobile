-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table (extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Detailers table
CREATE TABLE IF NOT EXISTS detailers (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  is_online BOOLEAN DEFAULT FALSE,
  location POINT, -- PostGIS point for lat/lng
  acceptance_rate DECIMAL(5,2) DEFAULT 100.00,
  rating DECIMAL(3,2) DEFAULT 5.00,
  total_jobs INTEGER DEFAULT 0,
  total_earnings DECIMAL(10,2) DEFAULT 0.00,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Bookings table
CREATE TABLE IF NOT EXISTS bookings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id UUID REFERENCES users(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT,
  vehicle JSONB, -- { year, make, model, color, license_plate }
  service TEXT NOT NULL,
  service_price DECIMAL(10,2) NOT NULL,
  scheduled_date DATE NOT NULL,
  scheduled_time TIME NOT NULL,
  address TEXT NOT NULL,
  location POINT, -- PostGIS point for lat/lng
  payment_intent_id TEXT,
  status TEXT NOT NULL DEFAULT 'pending', -- pending, assigned, accepted, in_progress, completed, cancelled
  detailer_id UUID REFERENCES detailers(id) ON DELETE SET NULL,
  assigned_detailer_id UUID REFERENCES detailers(id) ON DELETE SET NULL,
  assignment_attempts JSONB DEFAULT '[]'::jsonb,
  linked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_bookings_customer_id ON bookings(customer_id);
CREATE INDEX IF NOT EXISTS idx_bookings_customer_email ON bookings(customer_email);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
CREATE INDEX IF NOT EXISTS idx_bookings_detailer_id ON bookings(detailer_id);
CREATE INDEX IF NOT EXISTS idx_bookings_scheduled_date ON bookings(scheduled_date);
CREATE INDEX IF NOT EXISTS idx_detailers_is_online ON detailers(is_online);
CREATE INDEX IF NOT EXISTS idx_detailers_location ON detailers USING GIST(location);
CREATE INDEX IF NOT EXISTS idx_bookings_location ON bookings USING GIST(location);

-- Enable Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE detailers ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;

-- RLS Policies for users
CREATE POLICY "Users can read their own profile"
  ON users FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON users FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile"
  ON users FOR INSERT
  WITH CHECK (auth.uid() = id);

-- RLS Policies for detailers
CREATE POLICY "Anyone can read detailer profiles"
  ON detailers FOR SELECT
  USING (true);

CREATE POLICY "Detailers can update their own profile"
  ON detailers FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Detailers can insert their own profile"
  ON detailers FOR INSERT
  WITH CHECK (auth.uid() = id);

-- RLS Policies for bookings
CREATE POLICY "Users can read their own bookings"
  ON bookings FOR SELECT
  USING (
    auth.uid() = customer_id OR
    auth.uid() = detailer_id OR
    auth.uid() = assigned_detailer_id
  );

CREATE POLICY "Authenticated users can create bookings"
  ON bookings FOR INSERT
  WITH CHECK (auth.role() = 'authenticated' OR auth.uid() = customer_id);

CREATE POLICY "Users can update their own bookings"
  ON bookings FOR UPDATE
  USING (
    auth.uid() = customer_id OR
    auth.uid() = detailer_id OR
    auth.uid() = assigned_detailer_id
  );

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers to auto-update updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_detailers_updated_at BEFORE UPDATE ON detailers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_bookings_updated_at BEFORE UPDATE ON bookings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
