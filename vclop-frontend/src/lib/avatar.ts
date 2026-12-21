/**
 * Avatar utility functions for generating profile pictures
 */

/**
 * Get customer's avatar - uses uploaded photo if available, otherwise generates one
 * @param customer - Customer object with optional photoPath
 * @param firstName - Customer's first name
 * @param lastName - Customer's last name
 * @returns URL to avatar image
 */
export function getCustomerAvatar(
  firstName: string,
  lastName: string,
  photoPath?: string | null
): string {
  // If customer has uploaded photo, use that
  if (photoPath) {
    // If it's a full URL, return as-is
    if (photoPath.startsWith('http')) {
      return photoPath;
    }
    // If it starts with /uploads, it's already the correct path
    if (photoPath.startsWith('/uploads/')) {
      const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
      return `${baseUrl}${photoPath}`;
    }
    // Otherwise, construct the URL with /uploads prefix
    const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
    return `${baseUrl}/uploads/${photoPath}`;
  }

  // Fall back to generated avatar
  const seed = `${firstName}-${lastName}`.toLowerCase().replace(/\s+/g, '-');
  return `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(seed)}&backgroundColor=0066CC,00A86B,FFB900,D13438,8E44AD,E67E22`;
}

/**
 * Generate avatar URL for a user
 * @param firstName - User's first name
 * @param lastName - User's last name
 * @returns URL to avatar image
 */
export function getUserAvatar(firstName: string, lastName: string): string {
  const seed = `${firstName}-${lastName}`.toLowerCase().replace(/\s+/g, '-');
  
  return `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(seed)}&backgroundColor=3B82F6,10B981,F59E0B,EF4444,8B5CF6,EC4899`;
}

/**
 * Get initials from name
 * @param firstName - First name
 * @param lastName - Last name
 * @returns Two-letter initials
 */
export function getInitials(firstName: string, lastName: string): string {
  return `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase();
}

/**
 * Generate a local SVG avatar (no external API calls)
 * Useful for offline mode or when you want to self-host
 */
export function generateLocalAvatar(firstName: string, lastName: string): string {
  const initials = getInitials(firstName, lastName);
  const colors = ['#0066CC', '#00A86B', '#FFB900', '#D13438', '#8E44AD', '#E67E22'];
  
  // Simple hash function to pick a consistent color
  const hash = (firstName + lastName).split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const color = colors[hash % colors.length];
  
  const svg = `
    <svg width="100" height="100" xmlns="http://www.w3.org/2000/svg">
      <rect width="100" height="100" fill="${color}"/>
      <text x="50" y="50" text-anchor="middle" dy=".35em" fill="white" font-size="40" font-weight="600" font-family="system-ui, -apple-system, sans-serif">
        ${initials}
      </text>
    </svg>
  `.trim();
  
  return `data:image/svg+xml;base64,${btoa(svg)}`;
}
