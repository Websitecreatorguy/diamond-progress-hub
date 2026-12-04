CREATE TABLE public.sitewatch_scan_limits (
  user_id uuid PRIMARY KEY,
  window_started_at timestamptz NOT NULL DEFAULT now(),
  scan_count integer NOT NULL DEFAULT 0
);
GRANT ALL ON public.sitewatch_scan_limits TO service_role;
ALTER TABLE public.sitewatch_scan_limits ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.consume_sitewatch_scan()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE accepted boolean;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Sign in to scan websites';
  END IF;
  INSERT INTO public.sitewatch_scan_limits AS limits (user_id, window_started_at, scan_count)
  VALUES (auth.uid(), now(), 1)
  ON CONFLICT (user_id) DO UPDATE
  SET window_started_at = CASE WHEN limits.window_started_at <= now() - interval '1 minute' THEN now() ELSE limits.window_started_at END,
      scan_count = CASE WHEN limits.window_started_at <= now() - interval '1 minute' THEN 1 ELSE limits.scan_count + 1 END
  WHERE limits.window_started_at <= now() - interval '1 minute' OR limits.scan_count < 5
  RETURNING true INTO accepted;
  RETURN COALESCE(accepted, false);
END;
$$;
REVOKE ALL ON FUNCTION public.consume_sitewatch_scan() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.consume_sitewatch_scan() TO authenticated;
COMMENT ON TABLE public.sitewatch_scan_limits IS 'Atomic SiteWatch rate limit: five attempts per account per fixed one-minute window. No client table access.';