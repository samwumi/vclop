-- Add photo field to customers table
ALTER TABLE customers 
ADD COLUMN photoPath VARCHAR(500) NULL AFTER businessAddress;
