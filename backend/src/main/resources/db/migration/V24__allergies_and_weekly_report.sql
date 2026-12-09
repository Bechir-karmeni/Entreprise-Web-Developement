-- Settings page: the user's allergies (comma-separated allergen names, shown as warnings)
-- and whether the weekly email report is wanted (opt-in, off by default).
ALTER TABLE user_preferences ADD COLUMN allergens VARCHAR(200) NOT NULL DEFAULT '';
ALTER TABLE user_preferences ADD COLUMN weekly_report BOOLEAN NOT NULL DEFAULT FALSE;
