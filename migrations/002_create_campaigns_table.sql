-- Migration 002: Create Campaigns Table
-- Table for storing crowdfunding campaign information
-- Exact schema as specified in requirements

CREATE TABLE IF NOT EXISTS Campaigns (
    campaign_id SERIAL PRIMARY KEY,
    contract_address VARCHAR(255) NOT NULL UNIQUE,
    creator_id INTEGER NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    goal_amount DECIMAL(36, 18) NOT NULL,
    current_amount DECIMAL(36, 18) DEFAULT 0,
    start_date TIMESTAMP NOT NULL,
    end_date TIMESTAMP NOT NULL,
    status VARCHAR(20) NOT NULL CHECK (status IN ('active', 'successful', 'failed', 'cancelled')),
    image_path VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Add foreign key constraint to Users table
ALTER TABLE Campaigns
ADD CONSTRAINT fk_campaigns_creator
FOREIGN KEY (creator_id) REFERENCES Users(user_id) ON DELETE CASCADE;

-- Add constraint to ensure goal_amount is positive
ALTER TABLE Campaigns
ADD CONSTRAINT check_goal_amount_positive CHECK (goal_amount > 0);

-- Add constraint to ensure current_amount is not negative
ALTER TABLE Campaigns
ADD CONSTRAINT check_current_amount_positive CHECK (current_amount >= 0);

-- Add constraint to ensure end_date is after start_date
ALTER TABLE Campaigns
ADD CONSTRAINT check_end_after_start CHECK (end_date > start_date);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_campaigns_creator_id ON Campaigns(creator_id);
CREATE INDEX IF NOT EXISTS idx_campaigns_status ON Campaigns(status);
CREATE INDEX IF NOT EXISTS idx_campaigns_start_date ON Campaigns(start_date);
CREATE INDEX IF NOT EXISTS idx_campaigns_end_date ON Campaigns(end_date);
CREATE INDEX IF NOT EXISTS idx_campaigns_contract_address ON Campaigns(contract_address);

-- Create trigger for updated_at
CREATE TRIGGER update_campaigns_updated_at
    BEFORE UPDATE ON Campaigns
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
