-- Anti-food-waste fridge: an optional expiry date per item, the day it was added,
-- and what happened to removed items (used or thrown away) for the monthly waste score.
ALTER TABLE fridge_items ADD COLUMN expires_on DATE;
ALTER TABLE fridge_items ADD COLUMN added_on DATE NOT NULL DEFAULT CURRENT_DATE;

CREATE TABLE fridge_outcomes (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    outcome VARCHAR(10) NOT NULL CHECK (outcome IN ('USED', 'WASTED')),
    recorded_on DATE NOT NULL
);

CREATE INDEX idx_fridge_outcomes_user_date ON fridge_outcomes (user_id, recorded_on);
