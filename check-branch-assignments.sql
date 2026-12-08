-- Check accountants and their branch assignments
SELECT 
  u.id,
  u.email,
  u.firstName,
  u.lastName,
  u.branchId as assigned_branch,
  b.name as branch_name,
  GROUP_CONCAT(DISTINCT p.code) as permissions
FROM users u
LEFT JOIN branches b ON u.branchId = b.id
LEFT JOIN user_roles ur ON u.id = ur.userId
LEFT JOIN role_permissions rp ON ur.roleId = rp.roleId
LEFT JOIN permissions p ON rp.permissionId = p.id
WHERE p.code = 'virtual_accounts:reconcile'
  AND u.deletedAt IS NULL
GROUP BY u.id;

-- Check a sample of customers with active loans and their branches
SELECT 
  c.id,
  c.customerNumber,
  c.firstName,
  c.lastName,
  c.branchId,
  b.name as branch_name,
  l.loanNumber,
  l.status as loan_status
FROM customers c
LEFT JOIN branches b ON c.branchId = b.id
INNER JOIN loans l ON c.id = l.customerId
WHERE l.status IN ('ACTIVE', 'DEFAULTED')
  AND c.deletedAt IS NULL
ORDER BY c.branchId, c.customerNumber
LIMIT 20;
