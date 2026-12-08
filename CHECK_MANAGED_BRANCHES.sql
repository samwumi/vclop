-- Check managed branches for accountants
SELECT 
  u.email,
  u.firstName,
  u.lastName,
  u.branchId as primary_branch,
  b1.name as primary_branch_name,
  umb.branchId as managed_branch_id,
  b2.name as managed_branch_name
FROM users u
LEFT JOIN user_roles ur ON u.id = ur.userId
LEFT JOIN role_permissions rp ON ur.roleId = rp.roleId
LEFT JOIN permissions p ON rp.permissionId = p.id
LEFT JOIN branches b1 ON u.branchId = b1.id
LEFT JOIN user_managed_branches umb ON u.id = umb.userId
LEFT JOIN branches b2 ON umb.branchId = b2.id
WHERE p.code = 'virtual_accounts:reconcile'
  AND u.deletedAt IS NULL
ORDER BY u.email, managed_branch_name;
