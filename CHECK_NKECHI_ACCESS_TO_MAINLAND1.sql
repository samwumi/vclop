-- Check if Nkechi Celestina has access to Mainland 1 branch
SELECT 
  u.email,
  u.firstName,
  u.lastName,
  u.branchId as primary_branch_id,
  b1.name as primary_branch_name,
  ub.branchId as managed_branch_id,
  b2.name as managed_branch_name,
  ub.canViewLoans,
  ub.revokedAt
FROM users u
LEFT JOIN branches b1 ON u.branchId = b1.id
LEFT JOIN user_branches ub ON u.id = ub.userId
LEFT JOIN branches b2 ON ub.branchId = b2.id
WHERE u.email = 'nkechicelestina8@gmail.com'
  AND u.deletedAt IS NULL
ORDER BY b2.name;

-- Also check which branch Mainland 1 actually is (in case of naming variations)
SELECT id, code, name 
FROM branches 
WHERE name LIKE '%mainland%' 
ORDER BY name;
