-- Add user management permissions to System Admin role
-- This allows admins to view users and assign roles/permissions from the dashboard

-- Get permission IDs
SET @users_read_id = (SELECT id FROM permissions WHERE code = 'users:read');
SET @users_create_id = (SELECT id FROM permissions WHERE code = 'users:create');
SET @users_update_id = (SELECT id FROM permissions WHERE code = 'users:update');
SET @users_delete_id = (SELECT id FROM permissions WHERE code = 'users:delete');
SET @users_manage_id = (SELECT id FROM permissions WHERE code = 'users:manage');

-- Get System Admin role ID
SET @system_admin_role = (SELECT id FROM roles WHERE code = 'SYSTEM_ADMIN');

-- Check which permissions exist
SELECT 
  'users:read' as permission, @users_read_id as permission_id
UNION ALL SELECT 'users:create', @users_create_id
UNION ALL SELECT 'users:update', @users_update_id
UNION ALL SELECT 'users:delete', @users_delete_id
UNION ALL SELECT 'users:manage', @users_manage_id;

-- Add users:read to System Admin if not exists
INSERT INTO role_permissions (id, roleId, permissionId, createdAt)
SELECT UUID(), @system_admin_role, @users_read_id, NOW()
WHERE @users_read_id IS NOT NULL 
  AND @system_admin_role IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM role_permissions 
    WHERE roleId = @system_admin_role AND permissionId = @users_read_id
  );

-- Add users:create to System Admin if not exists
INSERT INTO role_permissions (id, roleId, permissionId, createdAt)
SELECT UUID(), @system_admin_role, @users_create_id, NOW()
WHERE @users_create_id IS NOT NULL 
  AND @system_admin_role IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM role_permissions 
    WHERE roleId = @system_admin_role AND permissionId = @users_create_id
  );

-- Add users:update to System Admin if not exists
INSERT INTO role_permissions (id, roleId, permissionId, createdAt)
SELECT UUID(), @system_admin_role, @users_update_id, NOW()
WHERE @users_update_id IS NOT NULL 
  AND @system_admin_role IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM role_permissions 
    WHERE roleId = @system_admin_role AND permissionId = @users_update_id
  );

-- Add users:delete to System Admin if not exists
INSERT INTO role_permissions (id, roleId, permissionId, createdAt)
SELECT UUID(), @system_admin_role, @users_delete_id, NOW()
WHERE @users_delete_id IS NOT NULL 
  AND @system_admin_role IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM role_permissions 
    WHERE roleId = @system_admin_role AND permissionId = @users_delete_id
  );

-- Add users:manage to System Admin if not exists
INSERT INTO role_permissions (id, roleId, permissionId, createdAt)
SELECT UUID(), @system_admin_role, @users_manage_id, NOW()
WHERE @users_manage_id IS NOT NULL 
  AND @system_admin_role IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM role_permissions 
    WHERE roleId = @system_admin_role AND permissionId = @users_manage_id
  );

-- Verify: Show all user management permissions for System Admin
SELECT 
  r.name as role_name,
  r.code as role_code,
  GROUP_CONCAT(p.code ORDER BY p.code SEPARATOR ', ') as user_permissions
FROM role_permissions rp
INNER JOIN roles r ON rp.roleId = r.id
INNER JOIN permissions p ON rp.permissionId = p.id
WHERE r.code = 'SYSTEM_ADMIN'
  AND p.code LIKE 'users%'
GROUP BY r.id, r.name, r.code;
