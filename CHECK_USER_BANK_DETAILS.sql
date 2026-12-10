-- Check if Adedeji Jocular has bank details in the database
SELECT 
  id,
  email,
  firstName,
  lastName,
  bankAccountNumber,
  bankCode,
  bankName,
  createdAt,
  updatedAt
FROM users
WHERE email = 'adedeji.jocular@gmail.com'
  AND deletedAt IS NULL;
