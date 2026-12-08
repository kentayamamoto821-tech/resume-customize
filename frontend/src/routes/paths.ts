export const paths = {
  home: '/',
  workflow: '/#workflow',
  users: '/users',
  documents: '/documents',
  ai: '/ai',
  document: (id: number) => `/documents/${id}`,
} as const;
