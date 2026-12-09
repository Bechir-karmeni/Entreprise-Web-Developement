-- Recipes created by users (private to their owner). Starter recipes keep owner_user_id NULL and stay public.
ALTER TABLE recipes ADD COLUMN owner_user_id UUID REFERENCES users (id) ON DELETE CASCADE;
CREATE INDEX ix_recipes_owner ON recipes (owner_user_id);

-- Hunger and mood journal: how full and how energetic the user felt after a meal (1 = very low, 5 = very high).
CREATE TABLE meal_feelings (
    user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    log_date DATE NOT NULL,
    meal_type VARCHAR(20) NOT NULL,
    fullness SMALLINT NOT NULL CHECK (fullness BETWEEN 1 AND 5),
    energy SMALLINT NOT NULL CHECK (energy BETWEEN 1 AND 5),
    note VARCHAR(200),
    PRIMARY KEY (user_id, log_date, meal_type)
);
