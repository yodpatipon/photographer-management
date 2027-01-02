-- ============================================================================
-- Migration: 002_customers_social_and_packages.sql
-- Adds instagram & facebook columns to customers, and service_packages to user_settings
-- ============================================================================

ALTER TABLE public.customers
  ADD COLUMN IF NOT EXISTS instagram TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS facebook TEXT NOT NULL DEFAULT '';

ALTER TABLE public.user_settings
  ADD COLUMN IF NOT EXISTS service_packages JSONB NOT NULL DEFAULT '[]'::jsonb;
