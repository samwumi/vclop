-- Add employees:read permission to System Admin and HR Manager roles
-- This allows them to view employee employment history and approve submissions

-- Get the employees:read permission ID
SET @employees_read_id = (SELECT id FROM permissions WHERE code = 'employees:read');
SET @employees_review_id = (SELECT id FROM permissions WHERE code = 'employees:review');

-- Check if permissions exist
SELECT 
  @employees_read_id as employees_read_permission_id,
  @employees_review_id as employees_review_permission_id;

-- Get System Admin and HR Manager role IDs
SET @system_admin_role = (SELECT id FROM roles WHERE code = 'SYSTEM_ADMIN');
SET @hr_manager_role = (SELECT id FROM roles WHERE code = 'HR_MANAGER');

-- Add employees:read to System Admin if not exists
INSERT INTO role_permissions (id, roleId, permissionId, createdAt)
SELECT UUID(), @system_admin_role, @employees_read_id, NOW()
WHERE @employees_read_id IS NOT NULL 
  AND @system_admin_role IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM role_permissions 
    WHERE roleId = @system_admin_role AND permissionId = @employees_read_id
  );

-- Add employees:read to HR Manager if not exists
INSERT INTO role_permissions (id, roleId, permissionId, createdAt)
SELECT UUID(), @hr_manager_role, @employees_read_id, NOW()
WHERE @employees_read_id IS NOT NULL 
  AND @hr_manager_role IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM role_permissions 
    WHERE roleId = @hr_manager_role AND permissionId = @employees_read_id
  );

-- Add employees:review to System Admin if not exists
INSERT INTO role_permissions (id, roleId, permissionId, createdAt)
SELECT UUID(), @system_admin_role, @employees_review_id, NOW()
WHERE @employees_review_id IS NOT NULL 
  AND @system_admin_role IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM role_permissions 
    WHERE roleId = @system_admin_role AND permissionId = @employees_review_id
  );

-- Add employees:review to HR Manager if not exists (they should already have it)
INSERT INTO role_permissions (id, roleId, permissionId, createdAt)
SELECT UUID(), @hr_manager_role, @employees_review_id, NOW()
WHERE @employees_review_id IS NOT NULL 
  AND @hr_manager_role IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM role_permissions 
    WHERE roleId = @hr_manager_role AND permissionId = @employees_review_id
  );

-- Verify: Show all employee-related permissions for these roles
SELECT 
  r.name as role_name,
  r.code as role_code,
  GROUP_CONCAT(p.code ORDER BY p.code SEPARATOR ', ') as employee_permissions
FROM role_permissions rp
INNER JOIN roles r ON rp.roleId = r.id
INNER JOIN permissions p ON rp.permissionId = p.id
WHERE r.code IN ('SYSTEM_ADMIN', 'HR_MANAGER')
  AND p.code LIKE 'employees%'
GROUP BY r.id, r.name, r.code
ORDER BY r.name;
