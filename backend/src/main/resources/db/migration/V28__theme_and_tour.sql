-- Colour theme (light, dark or system) and whether the user has finished the first-visit tour.
ALTER TABLE user_preferences ADD COLUMN theme VARCHAR(6) NOT NULL DEFAULT 'light';
ALTER TABLE user_preferences ADD COLUMN tour_done BOOLEAN NOT NULL DEFAULT FALSE;
