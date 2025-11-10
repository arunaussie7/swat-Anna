-- Create user roles enum
CREATE TYPE public.user_role AS ENUM ('admin', 'branch_officer', 'higher_officer');

-- Create user profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL,
  designation TEXT NOT NULL,
  city TEXT,
  photo_url TEXT,
  role public.user_role NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Create accused records table
CREATE TABLE public.accused_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  email TEXT,
  phone_1 TEXT NOT NULL,
  phone_2 TEXT,
  photo_url TEXT,
  fir_copy_url TEXT,
  crime_description TEXT NOT NULL,
  category TEXT NOT NULL,
  status TEXT DEFAULT 'Pending' NOT NULL,
  registered_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  modified_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  registered_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  modified_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accused_records ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view their own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = user_id);

-- Accused records policies
CREATE POLICY "Authenticated users can view accused records"
  ON public.accused_records FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert accused records"
  ON public.accused_records FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update accused records"
  ON public.accused_records FOR UPDATE
  TO authenticated
  USING (true);

CREATE POLICY "Admin can delete accused records"
  ON public.accused_records FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- Create storage buckets for photos and FIR copies
INSERT INTO storage.buckets (id, name, public)
VALUES ('accused-photos', 'accused-photos', true);

INSERT INTO storage.buckets (id, name, public)
VALUES ('fir-copies', 'fir-copies', true);

INSERT INTO storage.buckets (id, name, public)
VALUES ('profile-photos', 'profile-photos', true);

-- Storage policies
CREATE POLICY "Authenticated users can upload accused photos"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'accused-photos');

CREATE POLICY "Anyone can view accused photos"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'accused-photos');

CREATE POLICY "Authenticated users can upload FIR copies"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'fir-copies');

CREATE POLICY "Anyone can view FIR copies"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'fir-copies');

CREATE POLICY "Authenticated users can upload profile photos"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'profile-photos');

CREATE POLICY "Anyone can view profile photos"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'profile-photos');

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_accused_records_updated_at
  BEFORE UPDATE ON public.accused_records
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();