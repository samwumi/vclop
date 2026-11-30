-- Verify Bank Details Were Saved
-- Check if your bank details are in the database

SELECT 
    id,
    email,
    firstName,
    lastName,
    bankAccountNumber,
    bankCode,
    bankName,
    updatedAt,
    CASE 
        WHEN bankAccountNumber IS NOT NULL AND bankCode IS NOT NULL AND bankName IS NOT NULL 
        THEN '✅ All bank details saved'
        ELSE '❌ Missing bank details'
    END as status
FROM users 
WHERE email = 'your-email@example.com'  -- ← CHANGE TO YOUR EMAIL
ORDER BY updatedAt DESC
LIMIT 1;

-- If you see your details here but not in the UI, it's a frontend cache issue
