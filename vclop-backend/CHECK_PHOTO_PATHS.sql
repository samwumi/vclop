-- Check what photoPath values are stored in the database
USE u215495167_vclop;

-- Show customers with photos
SELECT 
  id,
  customerNumber,
  firstName,
  lastName,
  photoPath,
  updatedAt
FROM customers
WHERE photoPath IS NOT NULL
ORDER BY updatedAt DESC
LIMIT 10;

-- If you recently uploaded, check the specific customer
-- Replace with the actual customer ID
SELECT 
  id,
  customerNumber,
  CONCAT(firstName, ' ', lastName) as name,
  photoPath,
  updatedAt
FROM customers
WHERE id = 'C6e8089f-1afc-4d2c-a29a-d6f4ddd92534'  -- Replace with actual customer ID
   OR customerNumber = 'VC-000413';
