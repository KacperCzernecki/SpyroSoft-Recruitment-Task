CREATE TABLE chargers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    location TEXT NOT NULL,
    power_kw NUMERIC NOT NULL CHECK(power_kw > 0)
)