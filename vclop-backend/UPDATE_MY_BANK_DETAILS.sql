-- Update Your Bank Details (Works for ANY employment status)
-- This updates the users table directly, bypassing employment workflow

-- Step 1: Check current details
SELECT 
    email,
    firstName,
    lastName,
    bankAccountNumber,
    bankCode,
    bankName
FROM users 
WHERE email = 'your-email@example.com';  -- ← CHANGE TO YOUR EMAIL


-- Step 2: Update with your bank details
UPDATE users 
SET 
    bankAccountNumber = '0123456789',           -- ← YOUR 10-digit account number
    bankCode = '058',                           -- ← YOUR bank code
    bankName = 'Guaranty Trust Bank'            -- ← YOUR bank name
WHERE email = 'your-email@example.com';         -- ← YOUR EMAIL


-- Step 3: Verify update succeeded
SELECT 
    email,
    firstName,
    lastName,
    bankAccountNumber as account,
    bankCode as code,
    bankName as bank,
    'Updated Successfully!' as status
FROM users 
WHERE email = 'your-email@example.com'
AND bankAccountNumber IS NOT NULL;


-- ========================================
-- COMMON BANK CODES (Quick Reference)
-- ========================================
-- GTBank:         058
-- Access Bank:    044
-- Zenith:         057
-- UBA:            033
-- First Bank:     011
-- Fidelity:       070
-- FCMB:           214
-- Stanbic IBTC:   221
-- Sterling:       232
-- Union Bank:     032
-- Wema:           035
-- Polaris:        076
-- 
-- Digital Banks:
-- OPay:           999992
-- PalmPay:        999991
-- Kuda:           090267
-- Moniepoint:     090405
-- ========================================

-- NOTES:
-- 1. This updates users table directly (safe)
-- 2. Does NOT affect employment_periods table
-- 3. Works regardless of employment approval status
-- 4. Bank details stored separately from employment record
-- 5. Ready for disbursement testing immediately after update
