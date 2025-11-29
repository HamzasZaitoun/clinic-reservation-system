-- Clinic Management System Database Initialization
-- This script sets up the initial database structure and creates default admin user

-- Enable UUID extension (if needed)
-- CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Set timezone
SET timezone = 'UTC';

-- Create initial admin user (will be created by application)
-- The application will handle user creation during first startup

-- Create indexes for better performance
-- These will be created by Alembic migrations during application startup

-- Insert initial data if needed
-- This will be handled by the application seeding functionality

-- Log successful initialization
DO $$
BEGIN
    RAISE NOTICE 'Clinic Management System database initialized successfully';
END $$;
