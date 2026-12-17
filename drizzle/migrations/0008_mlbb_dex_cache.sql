CREATE TABLE public.mlbb_dex_events (
  id text PRIMARY KEY,
  name text NOT NULL,
  kind text NOT NULL,
  hero text,
  hero_name text,
  skin text,
  starts_at timestamptz,
  ends_at timestamptz,
  image_url text,
  link text,
  first_seen_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX mlbb_dex_events_starts_at_idx ON public.mlbb_dex_events (starts_at);

CREATE TABLE public.mlbb_dex_skins (
  id text PRIMARY KEY,
  hero text NOT NULL,
  hero_name text,
  name text NOT NULL,
  release text,
  release_date date,
  rarity text,
  series text,
  image_url text,
  first_seen_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX mlbb_dex_skins_release_idx ON public.mlbb_dex_skins (release DESC, id);

CREATE TABLE public.mlbb_dex_sync_state (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  status text NOT NULL DEFAULT 'never' CHECK (status IN ('never','success','error')),
  last_attempt_at timestamptz,
  last_success_at timestamptz,
  last_error text,
  events_count integer NOT NULL DEFAULT 0,
  skins_count integer NOT NULL DEFAULT 0,
  source_name text,
  source_url text,
  source_license text
);

GRANT SELECT ON public.mlbb_dex_events, public.mlbb_dex_skins, public.mlbb_dex_sync_state TO anon, authenticated;
GRANT ALL ON public.mlbb_dex_events, public.mlbb_dex_skins, public.mlbb_dex_sync_state TO service_role;

ALTER TABLE public.mlbb_dex_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mlbb_dex_skins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mlbb_dex_sync_state ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view MLBBDex events" ON public.mlbb_dex_events FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Anyone can view MLBBDex skins" ON public.mlbb_dex_skins FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Anyone can view MLBBDex update status" ON public.mlbb_dex_sync_state FOR SELECT TO anon, authenticated USING (true);

INSERT INTO public.mlbb_dex_sync_state (id) VALUES (true);