-- Add Your Bank Details for Testing
-- Replace the placeholders with your actual details

-- Step 1: Find your user ID (replace with your email)
SELECT 
    id,
    email,
    firstName,
    lastName,
    bankAccountNumber,
    bankCode,
    bankName
FROM users 
WHERE email = 'your-email@example.com';  -- ← CHANGE THIS TO YOUR EMAIL

-- Step 2: Add your bank details (replace with actual values)
UPDATE users 
SET 
    bankAccountNumber = '0123456789',           -- ← YOUR 10-digit account number
    bankCode = '058',                           -- ← YOUR bank code (see list below)
    bankName = 'Guaranty Trust Bank'            -- ← YOUR bank name
WHERE email = 'your-email@example.com';         -- ← YOUR EMAIL

-- Step 3: Verify it was saved
SELECT 
    email,
    firstName,
    lastName,
    bankAccountNumber,
    bankCode,
    bankName
FROM users 
WHERE email = 'your-email@example.com';         -- ← YOUR EMAIL


-- ========================================
-- COMMON NIGERIAN BANK CODES
-- ========================================
-- Access Bank:            044
-- Citibank:               023
-- Diamond Bank:           063
-- Ecobank Nigeria:        050
-- Fidelity Bank:          070
-- First Bank of Nigeria:  011
-- First City Monument Bank (FCMB): 214
-- Guaranty Trust Bank (GTBank):    058
-- Heritage Bank:          030
-- Keystone Bank:          082
-- Polaris Bank:           076
-- Providus Bank:          101
-- Stanbic IBTC Bank:      221
-- Standard Chartered:     068
-- Sterling Bank:          232
-- Union Bank:             032
-- United Bank for Africa (UBA):    033
-- Unity Bank:             215
-- Wema Bank:              035
-- Zenith Bank:            057

-- DIGITAL BANKS:
-- Kuda Bank:              090267
-- VFD Microfinance Bank:  090110
-- Rubies Bank:            090175
-- Sparkle:                090325
-- Moniepoint MFB:         090405
-- PalmPay:                999991
-- OPay:                   999992

-- ========================================
-- NOTES:
-- ========================================
-- 1. Use your REAL bank account for testing
-- 2. Double-check account number is correct
-- 3. Verify bank code matches your bank
-- 4. Test small amount first (₦100-₦500)
