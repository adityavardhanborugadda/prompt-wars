-- ==========================================================================
-- PHISHGUARD AI: SUPABASE POSTGRESQL DATABASE DDL MIGRATION SCHEMA
-- ==========================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Users Profile Table (Extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT,
  role TEXT DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Phishing & URL Scan History Ledger Table
CREATE TABLE IF NOT EXISTS public.scan_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  scan_type TEXT NOT NULL CHECK (scan_type IN ('email', 'sms', 'url', 'social')),
  input_target TEXT NOT NULL,
  classification TEXT NOT NULL CHECK (classification IN ('PHISHING', 'LEGITIMATE', 'SUSPICIOUS')),
  confidence NUMERIC(5,2) NOT NULL CHECK (confidence >= 0 AND confidence <= 100),
  risk_level TEXT NOT NULL CHECK (risk_level IN ('HIGH', 'MEDIUM', 'LOW')),
  suspicious_keywords TEXT[] DEFAULT '{}',
  explanation TEXT NOT NULL,
  recommendations TEXT[] DEFAULT '{}',
  domain_age_days INT DEFAULT 0,
  ssl_valid BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Security Reports & Threats Table
CREATE TABLE IF NOT EXISTS public.security_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  subject TEXT NOT NULL,
  details TEXT NOT NULL,
  threat_level TEXT DEFAULT 'HIGH' CHECK (threat_level IN ('HIGH', 'CRITICAL', 'MEDIUM', 'LOW')),
  status TEXT DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'INVESTIGATING', 'RESOLVED', 'CLOSED')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Seed Initial Security Telemetry Data
INSERT INTO public.scan_history (scan_type, input_target, classification, confidence, risk_level, suspicious_keywords, explanation, recommendations)
VALUES 
(
  'email',
  'URGENT: Your Bank Account Access Has Been Suspended! Click http://bit.ly/3x8q9 to verify SSN now.',
  'PHISHING',
  98.40,
  'HIGH',
  ARRAY['URGENT', 'Account Access Suspended', 'http://bit.ly/3x8q9', 'verify SSN'],
  'High-risk threat detected! Contains urgency triggers, shortened redirect URL, and sensitive credential harvesting requests.',
  ARRAY['Do NOT click on shortened links.', 'Never provide SSN via email.', 'Report sender address to corporate IT security immediately.']
),
(
  'sms',
  'USPS Alert: Your package delivery is on hold due to wrong street address. Update here: http://usps-track-parcel-verify.com',
  'PHISHING',
  94.20,
  'HIGH',
  ARRAY['package delivery on hold', 'wrong street address', 'usps-track-parcel-verify.com'],
  'Smishing attack vector! The domain usps-track-parcel-verify.com is a fake domain impersonating USPS.',
  ARRAY['Do not visit fake tracking domains.', 'Official USPS updates use usps.com only.', 'Delete SMS and block sender.']
),
(
  'url',
  'https://accounts.google.com/signin/v2/identifier',
  'LEGITIMATE',
  99.10,
  'LOW',
  ARRAY[]::TEXT[],
  'Official Google authentication endpoint. Valid SSL certificate, trusted WHOIS record, and verified domain authority.',
  ARRAY['Safe to proceed.', 'Ensure HTTPS lock icon remains active.']
);
