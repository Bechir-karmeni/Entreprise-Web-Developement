-- The avatar the user builds (a short list of option numbers, for example "skin=2;hair=5;") and the last day
-- the end-of-day review popped up, so it shows once per day on any device.
ALTER TABLE user_preferences ADD COLUMN avatar VARCHAR(120);
ALTER TABLE user_preferences ADD COLUMN day_review_shown_on DATE;
