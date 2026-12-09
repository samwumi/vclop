-- Check if System Administrator role has system:admin permission
SELECT 
  r.name as role_name,
  r.code as role_code,
  p.code as permission_code,
  p.name as permission_name
FROM role_permissions rp
INNER JOIN roles r ON rp.roleId = r.id
INNER JOIN permissions p ON rp.permissionId = p.id
WHERE r.code = 'SYSTEM_ADMIN'
  AND p.code = 'system:admin';
