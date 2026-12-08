-- Fix: Add staff_loans:create permission to all roles that have STAFF_LOANS:APPLY
-- This allows staff to actually apply for loans without permission errors

-- Get the permission ID for staff_loans:create
SET @permission_id = (SELECT id FROM permissions WHERE code = 'staff_loans:create');

-- Get all roles that have STAFF_LOANS:APPLY
INSERT INTO role_permissions (id, roleId, permissionId, createdAt)
SELECT DISTINCT 
  UUID(),
  rp.roleId,
  @permission_id,
  NOW()
FROM role_permissions rp
INNER JOIN permissions p ON rp.permissionId = p.id
WHERE p.code = 'STAFF_LOANS:APPLY'
  AND NOT EXISTS (
    SELECT 1 FROM role_permissions rp2
    WHERE rp2.roleId = rp.roleId 
      AND rp2.permissionId = @permission_id
  );

-- Verify the fix - show all roles with staff loan permissions
SELECT 
  r.name as role_name,
  r.code as role_code,
  GROUP_CONCAT(p.code ORDER BY p.code SEPARATOR ', ') as permissions
FROM role_permissions rp
INNER JOIN roles r ON rp.roleId = r.id
INNER JOIN permissions p ON rp.permissionId = p.id
WHERE p.code LIKE 'staff_loans%' OR p.code LIKE 'STAFF_LOANS%'
GROUP BY r.id, r.name, r.code
ORDER BY r.name;
