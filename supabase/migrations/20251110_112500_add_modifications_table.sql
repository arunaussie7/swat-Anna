-- Create modifications table to track changes to accused records
CREATE TABLE IF NOT EXISTS public.modifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  accused_id UUID REFERENCES public.accused_records(id) ON DELETE CASCADE NOT NULL,
  modified_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  changes JSONB NOT NULL,
  modification_date TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Enable RLS
ALTER TABLE public.modifications ENABLE ROW LEVEL SECURITY;

-- Policy: Authenticated users can view modifications
CREATE POLICY "Authenticated users can view modifications"
  ON public.modifications FOR SELECT
  TO authenticated
  USING (true);

-- Policy: Authenticated users can insert modifications
CREATE POLICY "Authenticated users can insert modifications"
  ON public.modifications FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_modifications_accused_id ON public.modifications(accused_id);
CREATE INDEX IF NOT EXISTS idx_modifications_modified_by ON public.modifications(modified_by);
CREATE INDEX IF NOT EXISTS idx_modifications_date ON public.modifications(modification_date);

