-- Check if staff_loans:create permission exists
SELECT * FROM permissions WHERE code = 'staff_loans:create';

-- Check which roles have this permission
SELECT 
  r.name as role_name,
  r.code as role_code,
  p.code as permission_code,
  p.name as permission_name
FROM role_permissions rp
INNER JOIN roles r ON rp.roleId = r.id
INNER JOIN permissions p ON rp.permissionId = p.id
WHERE p.code LIKE 'staff_loans%'
ORDER BY r.name, p.code;

-- Check if any users have staff loan permissions
SELECT 
  u.email,
  u.firstName,
  u.lastName,
  r.name as role_name,
  p.code as permission_code
FROM users u
INNER JOIN user_roles ur ON u.id = ur.userId
INNER JOIN role_permissions rp ON ur.roleId = rp.roleId
INNER JOIN roles r ON ur.roleId = r.id
INNER JOIN permissions p ON rp.permissionId = p.id
WHERE p.code LIKE 'staff_loans%'
  AND u.deletedAt IS NULL
ORDER BY u.email, p.code
LIMIT 20;
