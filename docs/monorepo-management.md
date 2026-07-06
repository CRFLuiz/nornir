# Monorepo Management

## Overview
Nornir uses Turborepo + pnpm workspaces for monorepo management.

## Structure
```
nornir/
├── apps/
│   ├── api/          # Express backend
│   └── web/          # React frontend
├── packages/
│   ├── shared/       # Shared types and utils
│   ├── tsconfig/     # Shared TypeScript configs
│   └── config/       # Shared ESLint configs
├── turbo.json        # Turborepo configuration
└── pnpm-workspace.yaml
```

## Common Commands

### Development
```bash
# Start all apps in dev mode
pnpm dev

# Start specific app
pnpm --filter @nornir/api dev
pnpm --filter @nornir/web dev
```

### Build
```bash
# Build all packages
pnpm build

# Build specific package and its dependencies
pnpm --filter @nornir/api build
```

### Type Checking
```bash
# Type check all packages
pnpm type-check

# Type check specific package
pnpm --filter @nornir/api type-check
```

### Linting
```bash
# Lint all packages
pnpm lint

# Lint specific package
pnpm --filter @nornir/api lint
```

## Adding Dependencies

### To a specific app
```bash
cd apps/api
pnpm add <package>
pnpm add -D <dev-package>
```

### To the root (shared dev dependencies)
```bash
pnpm add -w <package>
```

### Workspace dependencies
```json
{
  "dependencies": {
    "@repo/shared": "workspace:*"
  }
}
```

## Turborepo Caching

Turborepo caches build outputs. To clear cache:
```bash
pnpm clean
# or
rm -rf node_modules .turbo
```

## Best Practices

1. **Use workspace protocol** for internal dependencies
2. **Keep shared packages minimal** - only truly shared code
3. **Declare outputs** in turbo.json for proper caching
4. **Use --filter** for running tasks on specific packages
5. **Keep dependencies in sync** across packages
