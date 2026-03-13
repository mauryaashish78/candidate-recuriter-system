export const queryKeys = {
  candidates: {
    all: ['candidates'] as const,
    list: (filters: object) => ['candidates', 'list', filters] as const,
    detail: (id: string) => ['candidates', 'detail', id] as const,
  },
  dashboard: {
    metrics:    ['dashboard', 'metrics'] as const,
    region:     ['dashboard', 'region'] as const,
    source:     ['dashboard', 'source'] as const,
    recruiters: ['dashboard', 'recruiters'] as const,
  },
  users: {
    recruiters: ['users', 'recruiters'] as const,
  },
  presets: {
    all: ['presets'] as const,
  },
}
