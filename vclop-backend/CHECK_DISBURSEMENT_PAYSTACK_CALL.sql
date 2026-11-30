-- Check if Paystack API was called for your disbursement
-- This shows all disbursement records with Paystack details

SELECT 
    id,
    entityType,
    entityId,
    recipientType,
    amount,
    status,
    paystackRecipientCode,
    paystackTransferCode,
    paystackReference,
    failureReason,
    createdAt,
    updatedAt,
    
    -- Check if Paystack was called
    CASE 
        WHEN paystackTransferCode IS NOT NULL THEN '✅ YES - Paystack transfer initiated'
        WHEN paystackRecipientCode IS NOT NULL AND paystackTransferCode IS NULL THEN '⚠️ Recipient created but transfer not initiated'
        ELSE '❌ NO - Paystack not called yet'
    END as paystack_called_status,
    
    -- Detailed status
    CASE 
        WHEN status = 'SUCCESS' AND paystackTransferCode IS NOT NULL THEN '✅ Transfer successful'
        WHEN status = 'PROCESSING' AND paystackTransferCode IS NOT NULL THEN '⏳ Transfer in progress'
        WHEN status = 'FAILED' THEN CONCAT('❌ Failed: ', COALESCE(failureReason, 'Unknown'))
        WHEN status = 'PENDING' THEN '⏸️ Not processed yet'
        ELSE status
    END as detailed_status
    
FROM disbursement_transactions
ORDER BY createdAt DESC
LIMIT 10;


-- ============================================
-- Check specific disbursement by entity
-- ============================================

-- For a specific loan:
SELECT 
    dt.*,
    la.loanNumber,
    u.firstName,
    u.lastName,
    u.bankAccountNumber,
    u.bankCode,
    u.bankName
FROM disbursement_transactions dt
LEFT JOIN loan_applications la ON dt.entityId = la.id AND dt.entityType = 'LOAN'
LEFT JOIN users u ON dt.recipientId = u.id
WHERE dt.entityType = 'LOAN'
  AND la.loanNumber = 'L-2024-00123'  -- ← REPLACE WITH YOUR LOAN NUMBER
ORDER BY dt.createdAt DESC;


-- ============================================
-- Check Paystack transfer recipients created
-- ============================================

SELECT 
    id,
    recipientType,
    recipientId,
    paystackRecipientCode,
    accountNumber,
    accountName,
    bankCode,
    bankName,
    isActive,
    createdAt,
    
    CASE 
        WHEN paystackRecipientCode IS NOT NULL THEN '✅ Registered with Paystack'
        ELSE '❌ Not registered yet'
    END as paystack_registration_status
    
FROM paystack_transfer_recipients
ORDER BY createdAt DESC
LIMIT 10;


-- ============================================
-- Summary Stats
-- ============================================

SELECT 
    'Total Disbursements' as metric,
    COUNT(*) as count
FROM disbursement_transactions

UNION ALL

SELECT 
    'Paystack Called (has transferCode)' as metric,
    COUNT(*) as count
FROM disbursement_transactions
WHERE paystackTransferCode IS NOT NULL

UNION ALL

SELECT 
    'Success (Paystack confirmed)' as metric,
    COUNT(*) as count
FROM disbursement_transactions
WHERE status = 'SUCCESS'

UNION ALL

SELECT 
    'Failed' as metric,
    COUNT(*) as count
FROM disbursement_transactions
WHERE status = 'FAILED'

UNION ALL

SELECT 
    'Pending (not sent to Paystack yet)' as metric,
    COUNT(*) as count
FROM disbursement_transactions
WHERE status = 'PENDING' AND paystackTransferCode IS NULL;
