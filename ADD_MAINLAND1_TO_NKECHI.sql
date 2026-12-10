-- Add Mainland 1 branch access to Nkechi Celestina
INSERT INTO user_branches (id, userId, branchId, canViewLoans, grantedAt, createdAt)
SELECT 
  UUID(),
  u.id,
  'e1744b8a-4029-4c22-bc27-d0edab377d31', -- Mainland 1 branch ID
  1, -- canViewLoans = true
  NOW(),
  NOW()
FROM users u
WHERE u.email = 'nkechicelestina8@gmail.com'
  AND NOT EXISTS (
    SELECT 1 FROM user_branches 
    WHERE userId = u.id 
      AND branchId = 'e1744b8a-4029-4c22-bc27-d0edab377d31'
  );

-- Verify: Show Nkechi's branch access after adding Mainland 1
SELECT 
  u.email,
  u.firstName,
  b.name as branch_name,
  ub.canViewLoans
FROM user_branches ub
INNER JOIN users u ON ub.userId = u.id
INNER JOIN branches b ON ub.branchId = b.id
WHERE u.email = 'nkechicelestina8@gmail.com'
ORDER BY b.name;
