-- Check if your admin account has the required permissions for employment review
SELECT 
  u.id,
  u.email,
  u.firstName,
  u.lastName,
  GROUP_CONCAT(DISTINCT p.code ORDER BY p.code SEPARATOR ', ') as permissions
FROM users u
INNER JOIN user_roles ur ON u.id = ur.userId
INNER JOIN role_permissions rp ON ur.roleId = rp.roleId
INNER JOIN permissions p ON rp.permissionId = p.id
WHERE u.email = 'samwumi91@gmail.com'  -- Replace with your admin email
  AND (
    p.code LIKE 'employees%' OR 
    p.code LIKE 'system%' OR
    p.code = '*:*'
  )
GROUP BY u.id;
