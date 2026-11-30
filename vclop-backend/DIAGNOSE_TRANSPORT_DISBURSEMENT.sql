-- Diagnose Transport Disbursement Issue
-- Run this after approving a transport request

-- Step 1: Check if transport request was approved
SELECT 
    id,
    purpose,
    status,
    approvedAmount,
    requestedById,
    reviewedAt,
    'Transport Approved' as step
FROM transport_requests
WHERE status = 'APPROVED'
ORDER BY reviewedAt DESC
LIMIT 1;


-- Step 2: Check if disbursement was created
SELECT 
    dt.id,
    dt.entityType,
    dt.amount,
    dt.status,
    dt.paystackTransferCode,
    dt.failureReason,
    dt.createdAt,
    CASE 
        WHEN dt.paystackTransferCode IS NOT NULL THEN '✅ Paystack called (has transfer code)'
        WHEN dt.failureReason IS NOT NULL THEN CONCAT('❌ Failed: ', dt.failureReason)
        ELSE '⏳ Pending (not sent to Paystack yet)'
    END as paystack_status
FROM disbursement_transactions dt
WHERE dt.entityType = 'TRANSPORT'
ORDER BY dt.createdAt DESC
LIMIT 1;


-- Step 3: Check employee bank details
SELECT 
    u.id,
    u.firstName,
    u.lastName,
    u.bankAccountNumber,
    u.bankCode,
    u.bankName,
    CASE 
        WHEN u.bankAccountNumber IS NOT NULL AND u.bankCode IS NOT NULL AND u.bankName IS NOT NULL 
        THEN '✅ Bank details complete'
        ELSE '❌ Missing bank details'
    END as bank_status
FROM users u
WHERE u.id IN (
    SELECT requestedById FROM transport_requests 
    WHERE status = 'APPROVED' 
    ORDER BY reviewedAt DESC 
    LIMIT 1
);


-- Step 4: Check audit logs for disbursement
SELECT 
    al.action,
    al.description,
    al.isSuccess,
    al.createdAt
FROM audit_logs al
WHERE al.module = 'transport'
  AND al.description LIKE '%disbursement%'
ORDER BY al.createdAt DESC
LIMIT 5;


-- Step 5: Check Paystack recipient
SELECT 
    ptr.id,
    ptr.recipientType,
    ptr.paystackRecipientCode,
    ptr.accountNumber,
    ptr.bankCode,
    ptr.bankName,
    ptr.isActive,
    'Paystack Recipient Created' as status
FROM paystack_transfer_recipients ptr
WHERE ptr.recipientType = 'EMPLOYEE'
ORDER BY ptr.createdAt DESC
LIMIT 1;


-- ==========================================
-- Summary: What Should Happen
-- ==========================================
-- 1. Transport request status = APPROVED ✅
-- 2. Disbursement record created with entityType = TRANSPORT ✅
-- 3. Disbursement has paystackTransferCode (TRF_xxx) ✅
-- 4. Employee has bank details ✅
-- 5. Paystack recipient created ✅
-- 6. Status = PROCESSING or SUCCESS ✅

-- If any step fails, check the failureReason column
