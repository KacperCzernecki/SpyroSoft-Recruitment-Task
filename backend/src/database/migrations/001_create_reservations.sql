CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE TABLE reservations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    charger_id UUID NOT NULL REFERENCES chargers(id),
    client_id UUID NOT NULL,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL CHECK (end_time > start_time),
    EXCLUDE USING GIST (
    charger_id WITH =,
    tstzrange(start_time, end_time, '[)') WITH &&
)
)