-- Check Your Employment Record Status
-- Replace with your email

SELECT 
    u.email,
    u.firstName,
    u.lastName,
    u.bankAccountNumber,
    u.bankCode,
    u.bankName,
    ep.id as employment_id,
    ep.submissionStatus,
    ep.isEditable,
    ep.jobTitle,
    ep.hireDate
FROM users u
LEFT JOIN employment_periods ep ON ep.userId = u.id AND ep.isCurrent = 1
WHERE u.email = 'your-email@example.com';  -- ← CHANGE TO YOUR EMAIL


-- If submissionStatus is 'DRAFT' or 'NEEDS_REVISION':
--   → You can edit via UI at /hr/my-employment

-- If submissionStatus is 'SUBMITTED' or 'UNDER_REVIEW' or 'APPROVED':
--   → Record is locked, use SQL to update bank details

-- If employment_id is NULL:
--   → No employment record, create one first
