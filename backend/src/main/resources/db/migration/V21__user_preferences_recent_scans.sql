-- Settings that used to live in the browser's localStorage. Nothing is stored in the browser any more.
CREATE TABLE user_preferences (
    user_id                  UUID        PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    language                 VARCHAR(2)  NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'de')),
    lunch_tip_dismissed_on   DATE,
    updated_at               TIMESTAMPTZ NOT NULL
);

-- Products the user found by barcode, newest first. One row per food; scanning it again moves it to the top.
CREATE TABLE recent_barcode_scans (
    user_id     UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    food_id     UUID        NOT NULL REFERENCES foods (id) ON DELETE CASCADE,
    barcode     VARCHAR(14) NOT NULL,
    scanned_at  TIMESTAMPTZ NOT NULL,
    PRIMARY KEY (user_id, food_id)
);
CREATE INDEX idx_recent_barcode_scans_user ON recent_barcode_scans (user_id, scanned_at DESC);
