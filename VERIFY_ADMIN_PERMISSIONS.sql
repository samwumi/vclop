-- Verify what permissions your admin account actually has
SELECT 
  u.email,
  u.firstName,
  u.lastName,
  r.name as role_name,
  GROUP_CONCAT(DISTINCT p.code ORDER BY p.code SEPARATOR ', ') as permissions
FROM users u
INNER JOIN user_roles ur ON u.id = ur.userId
INNER JOIN roles r ON ur.roleId = r.id
INNER JOIN role_permissions rp ON r.id = rp.roleId
INNER JOIN permissions p ON rp.permissionId = p.id
WHERE u.email = 'samwumi91@gmail.com'  -- Replace with your actual email
  AND (p.code LIKE 'employees%' OR p.code LIKE 'users%' OR p.code = 'system:admin')
GROUP BY u.id, u.email, u.firstName, u.lastName, r.name;
