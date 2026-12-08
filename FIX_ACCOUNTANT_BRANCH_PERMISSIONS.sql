-- Fix: Enable canViewLoans for all accountants' managed branches
-- This restores their ability to see customers from all assigned branches

UPDATE user_branches ub
INNER JOIN users u ON ub.userId = u.id
INNER JOIN user_roles ur ON u.id = ur.userId
INNER JOIN role_permissions rp ON ur.roleId = rp.roleId
INNER JOIN permissions p ON rp.permissionId = p.id
SET 
  ub.canViewLoans = 1,
  ub.revokedAt = NULL
WHERE p.code = 'virtual_accounts:reconcile'
  AND u.deletedAt IS NULL;

-- Verify the fix
SELECT 
  u.email,
  u.firstName,
  u.lastName,
  b.name as managed_branch,
  ub.canViewLoans,
  ub.revokedAt
FROM user_branches ub
INNER JOIN users u ON ub.userId = u.id
INNER JOIN branches b ON ub.branchId = b.id
INNER JOIN user_roles ur ON u.id = ur.userId
INNER JOIN role_permissions rp ON ur.roleId = rp.roleId
INNER JOIN permissions p ON rp.permissionId = p.id
WHERE p.code = 'virtual_accounts:reconcile'
  AND u.deletedAt IS NULL
ORDER BY u.email, b.name;
