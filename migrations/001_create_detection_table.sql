-- Migration 001: Create Detection Table
-- Table for storing microorganism detection records from uploaded images
-- Exact schema as specified in requirements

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

-- Add foreign key constraint to Users table
ALTER TABLE Detection
ADD CONSTRAINT fk_detection_user
FOREIGN KEY (user_id) REFERENCES Users(user_id) ON DELETE SET NULL;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_detection_user_id ON Detection(user_id);
CREATE INDEX IF NOT EXISTS idx_detection_status ON Detection(status);
CREATE INDEX IF NOT EXISTS idx_detection_timestamp ON Detection(timestamp);

-- Create trigger for updated_at
CREATE TRIGGER update_detection_updated_at
    BEFORE UPDATE ON Detection
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
