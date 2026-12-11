export const paths = {
  home: '/',
  workflow: '/#workflow',
  users: '/users',
  documents: '/documents',
  jobDescriptions: '/job-descriptions',
  ai: '/ai',
  document: (id: number) => `/documents/${id}`,
} as const;
