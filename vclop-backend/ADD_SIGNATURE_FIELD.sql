-- Add signaturePath column to customers table for digital signatures
USE u215495167_vclop;

ALTER TABLE customers 
ADD COLUMN signaturePath VARCHAR(500) NULL 
COMMENT 'Customer digital signature image path';

-- Verify the column was added
DESCRIBE customers;
