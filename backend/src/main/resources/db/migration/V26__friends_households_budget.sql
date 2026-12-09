-- Friends: a request from one user to another; ACCEPTED makes them friends both ways.
CREATE TABLE friendships (
    id UUID PRIMARY KEY,
    requester_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    addressee_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    status VARCHAR(10) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT friendships_not_self CHECK (requester_id <> addressee_id),
    CONSTRAINT friendships_pair UNIQUE (requester_id, addressee_id)
);
CREATE INDEX friendships_addressee ON friendships (addressee_id);

-- Households share one fridge, shopping list and meal plan. The data is stored under the owner's user id.
CREATE TABLE households (
    id UUID PRIMARY KEY,
    name VARCHAR(60) NOT NULL,
    owner_user_id UUID NOT NULL UNIQUE REFERENCES users (id) ON DELETE CASCADE,
    invite_code VARCHAR(12) NOT NULL UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL
);

-- A user is in at most one household.
CREATE TABLE household_members (
    user_id UUID PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    household_id UUID NOT NULL REFERENCES households (id) ON DELETE CASCADE,
    joined_at TIMESTAMP WITH TIME ZONE NOT NULL
);
CREATE INDEX household_members_household ON household_members (household_id);

-- Optional food budget per day for the generated meal plan, in cents.
ALTER TABLE meal_plan_preferences ADD COLUMN daily_budget_cents INTEGER;
