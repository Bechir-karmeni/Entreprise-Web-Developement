-- Gamification: badges a user has earned, with the day they were first earned.
-- XP, levels and weekly challenges are calculated from the existing logs and are not stored.
CREATE TABLE user_badges (
    user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    badge_key VARCHAR(40) NOT NULL,
    earned_on DATE NOT NULL,
    PRIMARY KEY (user_id, badge_key)
);
