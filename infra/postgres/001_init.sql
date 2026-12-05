-- GarunYaan PostgreSQL + TimescaleDB + PostGIS schema

CREATE EXTENSION IF NOT EXISTS timescaledb;
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Multi-Tenant Hierarchy: Organizations (Admin) -> Fleets -> Users -> Vehicles
CREATE TABLE IF NOT EXISTS organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  plan_tier TEXT NOT NULL DEFAULT 'starter', -- starter | pro | enterprise
  vehicle_seat_limit INT NOT NULL DEFAULT 1,
  subscription_status TEXT NOT NULL DEFAULT 'trialing',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS fleets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  city TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id UUID REFERENCES organizations(id) ON DELETE SET NULL,
  fleet_id UUID REFERENCES fleets(id) ON DELETE SET NULL,
  role TEXT NOT NULL CHECK (role IN ('root', 'admin', 'fleet', 'driver', 'viewer')),
  full_name TEXT NOT NULL,
  phone TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS vehicles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fleet_id UUID NOT NULL REFERENCES fleets(id) ON DELETE CASCADE,
  registration_number TEXT NOT NULL,
  label TEXT,
  active_device_id TEXT UNIQUE,
  pairing_code TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Time-Series GPS Breadcrumbs (TimescaleDB Hypertable)
CREATE TABLE IF NOT EXISTS telemetry_points (
  vehicle_id UUID NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  device_id TEXT NOT NULL,
  recorded_at TIMESTAMPTZ NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  accuracy_m REAL,
  speed_kmh REAL,
  heading REAL,
  battery_pct SMALLINT,
  is_charging BOOLEAN DEFAULT FALSE,
  is_mock BOOLEAN DEFAULT FALSE,
  motion_state TEXT DEFAULT 'unknown',
  PRIMARY KEY (vehicle_id, recorded_at)
);

-- Convert telemetry_points into a time-partitioned TimescaleDB hypertable
SELECT create_hypertable('telemetry_points', 'recorded_at', if_not_exists => TRUE);

-- 3. Fast Current Vehicle Position Lookup (PostGIS Point)
CREATE TABLE IF NOT EXISTS latest_positions (
  vehicle_id UUID PRIMARY KEY REFERENCES vehicles(id) ON DELETE CASCADE,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  speed_kmh REAL NOT NULL DEFAULT 0,
  heading REAL NOT NULL DEFAULT 0,
  battery_pct SMALLINT,
  on_duty BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  geom GEOMETRY(Point, 4326) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_latest_positions_geom
  ON latest_positions USING GIST (geom);

-- 4. Geofences (Polygons checked via PostGIS ST_Contains)
CREATE TABLE IF NOT EXISTS geofences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  fleet_id UUID NOT NULL REFERENCES fleets(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  boundary GEOMETRY(Polygon, 4326) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_geofences_boundary
  ON geofences USING GIST (boundary);

-- Example Geofence Check Query:
-- SELECT g.id, g.name FROM geofences g
-- WHERE g.fleet_id = $1
--   AND ST_Contains(g.boundary, ST_SetSRID(ST_MakePoint($lng, $lat), 4326));
