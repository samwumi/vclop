-- Add staff_loans:read permission to all roles that have STAFF_LOANS:VIEW_OWN
-- This allows staff to view the "My Loans" page

-- Get the permission ID for staff_loans:read
SET @permission_id = (SELECT id FROM permissions WHERE code = 'staff_loans:read');

-- Check if the permission exists
SELECT @permission_id as staff_loans_read_permission_id;

-- Add staff_loans:read to all roles that have STAFF_LOANS:VIEW_OWN
INSERT INTO role_permissions (id, roleId, permissionId, createdAt)
SELECT DISTINCT 
  UUID(),
  rp.roleId,
  @permission_id,
  NOW()
FROM role_permissions rp
INNER JOIN permissions p ON rp.permissionId = p.id
WHERE p.code = 'STAFF_LOANS:VIEW_OWN'
  AND @permission_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM role_permissions rp2
    WHERE rp2.roleId = rp.roleId 
      AND rp2.permissionId = @permission_id
  );

-- Verify: Show all staff loan permissions by role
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
