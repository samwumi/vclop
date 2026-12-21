-- Verify photoPath column was added successfully
USE u215495167_vclop;

-- Check column exists
DESCRIBE customers;

-- Show just the photoPath column
SELECT 
  COLUMN_NAME,
  COLUMN_TYPE,
  IS_NULLABLE,
  COLUMN_DEFAULT,
  COLUMN_COMMENT
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_SCHEMA = 'u215495167_vclop'
  AND TABLE_NAME = 'customers'
  AND COLUMN_NAME = 'photoPath';
