// Minimal user model for payment context
export interface User {
  id: string;
  name: string;
  email: string;
}

// Helper to get current user from localStorage (mock for now)
export function getCurrentUserId(): string {
  const token = localStorage.getItem('auth_token');
  if (!token) {
    // Generate a mock user ID for development
    return `user-${Date.now()}`;
  }
  // In production, decode JWT to get user ID from 'sub' claim
  // For now, return mock
  return `user-12345`;
}
