-- Check if accountants have branch assignments in user_branches table
SELECT 
  u.email,
  u.firstName,
  u.lastName,
  u.branchId as primary_branch,
  b1.name as primary_branch_name,
  ub.branchId as managed_branch_id,
  b2.name as managed_branch_name,
  ub.canViewLoans,
  ub.revokedAt
FROM users u
LEFT JOIN user_roles ur ON u.id = ur.userId
LEFT JOIN role_permissions rp ON ur.roleId = rp.roleId
LEFT JOIN permissions p ON rp.permissionId = p.id
LEFT JOIN branches b1 ON u.branchId = b1.id
LEFT JOIN user_branches ub ON u.id = ub.userId
LEFT JOIN branches b2 ON ub.branchId = b2.id
WHERE p.code = 'virtual_accounts:reconcile'
  AND u.deletedAt IS NULL
ORDER BY u.email, b2.name;
