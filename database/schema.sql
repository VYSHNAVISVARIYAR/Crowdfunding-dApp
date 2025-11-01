-- Crowdfunding dApp Database Schema
-- Complete schema with all tables as specified in requirements
-- Compatible with PostgreSQL

-- Create database (uncomment if needed)
-- CREATE DATABASE crowdfunding_dapp;
-- USE crowdfunding_dapp;

-- Users Table (referenced by Detection and Campaigns)
CREATE TABLE IF NOT EXISTS Users (
    user_id SERIAL PRIMARY KEY,
    wallet_address VARCHAR(255) NOT NULL UNIQUE,
    email VARCHAR(255),
    username VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Detection Table (as specified in requirements)
CREATE TABLE IF NOT EXISTS Detection (
    detection_id SERIAL PRIMARY KEY,
    filename VARCHAR(255) NOT NULL,
    original_image_path VARCHAR(500) NOT NULL,
    processed_image_path VARCHAR(500),
    detected_organisms JSON,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    status VARCHAR(20) NOT NULL CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
    user_id INTEGER,
    analysis_parameters JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Campaigns Table (as specified in requirements)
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

-- Foreign Key Constraints
ALTER TABLE Detection
ADD CONSTRAINT fk_detection_user
FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE SET NULL;

ALTER TABLE Campaigns
ADD CONSTRAINT fk_campaigns_creator
FOREIGN KEY (creator_id) REFERENCES Users(user_id) ON DELETE CASCADE;

-- Data Validation Constraints
ALTER TABLE Campaigns
ADD CONSTRAINT check_goal_amount_positive CHECK (goal_amount > 0);

ALTER TABLE Campaigns
ADD CONSTRAINT check_current_amount_positive CHECK (current_amount >= 0);

ALTER TABLE Campaigns
ADD CONSTRAINT check_end_after_start CHECK (end_date > start_date);

-- Indexes for Performance
CREATE INDEX IF NOT EXISTS idx_users_wallet_address ON Users(wallet_address);
CREATE INDEX IF NOT EXISTS idx_detection_user_id ON Detection(user_id);
CREATE INDEX IF NOT EXISTS idx_detection_status ON Detection(status);
CREATE INDEX IF NOT EXISTS idx_detection_timestamp ON Detection(timestamp);
CREATE INDEX IF NOT EXISTS idx_campaigns_creator_id ON Campaigns(creator_id);
CREATE INDEX IF NOT EXISTS idx_campaigns_status ON Campaigns(status);
CREATE INDEX IF NOT EXISTS idx_campaigns_start_date ON Campaigns(start_date);
CREATE INDEX IF NOT EXISTS idx_campaigns_end_date ON Campaigns(end_date);
CREATE INDEX IF NOT EXISTS idx_campaigns_contract_address ON Campaigns(contract_address);

-- Triggers for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON Users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_detection_updated_at
    BEFORE UPDATE ON Detection
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_campaigns_updated_at
    BEFORE UPDATE ON Campaigns
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
