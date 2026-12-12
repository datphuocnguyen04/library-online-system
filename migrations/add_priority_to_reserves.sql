-- Migration: Add priority columns to reserves table for Priority Queue System
-- Run this SQL in your PostgreSQL database

ALTER TABLE reserves 
ADD COLUMN IF NOT EXISTS priority_expires_at TIMESTAMP DEFAULT NULL;

-- Add index for faster queries on priority expiration
CREATE INDEX IF NOT EXISTS idx_reserves_priority_expires ON reserves(priority_expires_at) WHERE priority_expires_at IS NOT NULL;

-- Update comment: 
-- priority_expires_at: When set, this user has exclusive borrowing rights until this time
-- When NULL and status = 'RESERVED', user is in queue but does not have priority yet
