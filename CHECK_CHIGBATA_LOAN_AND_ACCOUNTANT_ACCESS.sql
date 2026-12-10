-- Find Chigbata Sunday's loan and which branch it's in
SELECT 
  c.id as customer_id,
  c.customerNumber,
  c.firstName,
  c.lastName,
  c.branchId as customer_branch_id,
  b.name as customer_branch_name,
  la.id as loan_application_id,
  la.applicationNumber,
  la.status as loan_status,
  la.amount,
  l.loanNumber,
  l.status as disbursed_loan_status
FROM customers c
LEFT JOIN branches b ON c.branchId = b.id
LEFT JOIN loan_applications la ON c.id = la.customerId
LEFT JOIN loans l ON la.id = l.applicationId
WHERE (c.firstName LIKE '%Chigbata%' OR c.lastName LIKE '%Sunday%' OR c.firstName LIKE '%Sunday%')
  AND c.deletedAt IS NULL
  AND la.deletedAt IS NULL
ORDER BY la.createdAt DESC;

-- Now check which branches the accountants have access to
-- (This was fixed with the FIX_ACCOUNTANT_BRANCH_PERMISSIONS.sql script)
-- Let's verify if the fix was applied
SELECT 
  u.email,
  u.firstName,
  u.lastName,
  u.branchId as primary_branch,
  b1.name as primary_branch_name,
  ub.branchId as managed_branch_id,
  b2.name as managed_branch_name,
  ub.canViewLoans
FROM users u
INNER JOIN user_roles ur ON u.id = ur.userId
INNER JOIN role_permissions rp ON ur.roleId = rp.roleId
INNER JOIN permissions p ON rp.permissionId = p.id
LEFT JOIN branches b1 ON u.branchId = b1.id
LEFT JOIN user_branches ub ON u.id = ub.userId
LEFT JOIN branches b2 ON ub.branchId = b2.id
WHERE p.code = 'virtual_accounts:reconcile'
  AND u.deletedAt IS NULL
ORDER BY u.email, b2.name;
