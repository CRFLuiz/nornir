# Technical Research: Node.js/TypeScript Stack Recommendations (2026)

## 1. Express with TypeScript

### Recommended Project Structure

```
src/
├── config/              # Environment, database, app configuration
│   ├── env.ts           # Environment variables validation (zod)
│   ├── database.ts      # Prisma client singleton
│   └── logger.ts        # Pino logger instance
├── modules/             # Feature-based modules (NOT controllers/services/repos)
│   ├── users/
│   │   ├── users.controller.ts    # Route handlers
│   │   ├── users.service.ts       # Business logic
│   │   ├── users.repository.ts    # Database access (Prisma)
│   │   ├── users.schemas.ts       # Zod validation schemas
│   │   ├── users.types.ts         # TypeScript interfaces
│   │   └── users.routes.ts        # Express Router
│   ├── events/
│   └── integrations/
├── middleware/
│   ├── error-handler.ts
│   ├── auth.ts
│   ├── validate.ts
│   └── request-logger.ts
├── lib/                 # Shared utilities
│   ├── errors.ts        # Custom error classes
│   ├── prisma.ts        # Prisma client export
│   └── openrouter.ts    # LLM client
├── app.ts               # Express app setup
└── server.ts            # Entry point
```

**Key principle**: Module-based structure (not layer-based). Each module encapsulates its own routes, handlers, business logic, and data access.

### Error Handling Middleware

**Pattern**: Custom error classes + centralized error middleware

```typescript
// lib/errors.ts
export class AppError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public code: string,
    public isOperational = true
  ) {
    super(message);
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string) {
    super(404, `${resource} not found`, 'RESOURCE_NOT_FOUND');
  }
}

export class ValidationError extends AppError {
  constructor(details: ZodError) {
    super(400, 'Validation failed', 'VALIDATION_ERROR');
    this.details = details.flatten();
  }
}

// middleware/error-handler.ts
export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.details && { details: err.details }),
      },
    });
  }

  // Unexpected errors - log and return 500
  logger.error({ err, req: { method: req.method, url: req.url } }, 'Unhandled error');
  res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'Something went wrong' },
  });
}
```

**Package**: No extra package needed - use Express's built-in error handling with 4-argument middleware signature.

### Validation

**Recommendation: Zod** (`zod` v3.23+)

| Library | Pros | Cons |
|---------|------|------|
| **Zod** | TypeScript-first, infer types from schemas, composable, great DX, works with React Hook Form | Slightly larger bundle |
| Joi | Mature, well-documented | No TypeScript inference, verbose |
| class-validator | Decorator-based | Requires `class-transformer`, heavier, OOP overhead |

**Zod is the clear winner for TypeScript projects in 2026.**

```typescript
// modules/users/users.schemas.ts
import { z } from 'zod';

export const createUserSchema = z.object({
  body: z.object({
    email: z.string().email(),
    name: z.string().min(1).max(100),
  }),
});

export type CreateUserInput = z.infer<typeof createUserSchema>['body'];

// middleware/validate.ts
import { ZodSchema } from 'zod';

export function validate(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse({
      body: req.body,
      query: req.query,
      params: req.params,
    });

    if (!result.success) {
      throw new ValidationError(result.error);
    }

    req.validated = result.data;
    next();
  };
}
```

### Authentication Middleware

**Recommendation**: JWT + Passport.js or custom middleware

| Approach | When to use |
|----------|-------------|
| **Custom JWT middleware** | Simple token-based auth, full control |
| **Passport.js** (`passport` + `passport-jwt`) | Multiple strategies (JWT, OAuth, etc.) |
| **NextAuth.js / Auth.js** | If using Next.js (not applicable here) |

**For Nornir**: Custom JWT middleware with `jsonwebtoken` is sufficient. Nango handles OAuth for integrations.

```typescript
// middleware/auth.ts
import jwt from 'jsonwebtoken';

export function authenticate(req: Request, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace('Bearer ', '');

  if (!token) {
    throw new AppError(401, 'Authentication required', 'UNAUTHORIZED');
  }

  try {
    const payload = jwt.verify(token, env.JWT_SECRET);
    req.user = payload;
    next();
  } catch {
    throw new AppError(401, 'Invalid token', 'INVALID_TOKEN');
  }
}
```

### Logging

**Recommendation: Pino** (`pino` v9+)

| Logger | Performance | Structured | Ecosystem |
|--------|-------------|------------|-----------|
| **Pino** | ~3x faster than Winston | JSON by default | `pino-pretty` for dev |
| Winston | Good | Configurable | Larger ecosystem |
| Bunyan | Good | JSON | Less maintained |

**Pino wins for 2026**: Fastest, structured by default, excellent TypeScript support.

```typescript
// config/logger.ts
import pino from 'pino';

export const logger = pino({
  level: env.LOG_LEVEL || 'info',
  transport:
    env.NODE_ENV === 'development'
      ? { target: 'pino-pretty', options: { colorize: true } }
      : undefined,
});

// middleware/request-logger.ts
import pinoHttp from 'pino-http';

export const requestLogger = pinoHttp({ logger });
```

**Packages**: `pino`, `pino-pretty` (dev), `pino-http`

---

## 2. Prisma with PostgreSQL

### Schema Design for Multi-Tenant (Nornir)

Based on the Prisma documentation (models, relations, multi-schema), here's the recommended schema:

```prisma
// prisma/schema.prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ─── Urd (Past) ────────────────────────────────────────

model User {
  id            String    @id @default(cuid())
  email         String    @unique
  name          String?
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt

  // Relations
  integrations  Integration[]
  dashboards    Dashboard[]
  events        Event[]
  alertSettings AlertSetting[]
}

model Integration {
  id             String   @id @default(cuid())
  userId         String
  provider       IntegrationProvider
  accessToken    String   // Encrypted at rest
  refreshToken   String?  // Encrypted at rest
  expiresAt      DateTime?
  metadata       Json?    // Provider-specific data
  isActive       Boolean  @default(true)
  createdAt      DateTime @default(now())
  updatedAt      DateTime @updatedAt

  // Relations
  user           User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  events         Event[]

  @@index([userId, provider])
}

enum IntegrationProvider {
  GOOGLE_CALENDAR
  GMAIL
  OUTLOOK
  SLACK
}

// ─── Verdandi (Present) ────────────────────────────────

model Event {
  id              String    @id @default(cuid())
  userId          String
  integrationId   String?
  externalId      String?   // ID from source system
  title           String
  description     String?
  startTime       DateTime
  endTime         DateTime?
  location        String?
  source          EventSource
  status          EventStatus @default(UPCOMING)
  metadata        Json?     // Raw data from source
  createdAt       DateTime  @default(now())
  updatedAt       DateTime  @updatedAt

  // Relations
  user            User       @relation(fields: [userId], references: [id], onDelete: Cascade)
  integration     Integration? @relation(fields: [integrationId], references: [id])
  alerts          Alert[]

  @@index([userId, startTime])
  @@index([userId, status])
  @@index([externalId])
}

enum EventSource {
  CALENDAR
  EMAIL
  SLACK
  MANUAL
}

enum EventStatus {
  UPCOMING
  IN_PROGRESS
  COMPLETED
  CANCELLED
}

// ─── Skuld (Future) ────────────────────────────────────

model Alert {
  id          String    @id @default(cuid())
  eventId     String
  userId      String
  type        AlertType
  message     String
  scheduledAt DateTime
  sentAt      DateTime?
  status      AlertStatus @default(PENDING)
  createdAt   DateTime  @default(now())

  // Relations
  event       Event     @relation(fields: [eventId], references: [id], onDelete: Cascade)

  @@index([userId, scheduledAt])
  @@index([status, scheduledAt])
}

enum AlertType {
  REMINDER
  CONFLICT
  SUGGESTION
  SUMMARY
}

enum AlertStatus {
  PENDING
  SENT
  DISMISSED
}

// ─── Dashboards ────────────────────────────────────────

model Dashboard {
  id        String   @id @default(cuid())
  userId    String
  name      String
  isDefault Boolean  @default(false)
  filters   Json     // Dashboard filter configuration
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  // Relations
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
}

model AlertSetting {
  id        String   @id @default(cuid())
  userId    String
  type      AlertType
  enabled   Boolean  @default(true)
  config    Json?    // Type-specific configuration
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  // Relations
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([userId, type])
}
```

### Migration Workflow

```bash
# Development workflow
npx prisma migrate dev --name add_events_table    # Create migration
npx prisma migrate dev                            # Apply pending migrations
npx prisma studio                                 # Visual database browser

# Production deployment
npx prisma migrate deploy                         # Apply migrations (non-interactive)
npx prisma generate                               # Regenerate client

# Reset database (dev only)
npx prisma migrate reset                          # Drop all, reapply, seed
```

**Best practices**:
- Always name migrations descriptively
- Never modify existing migration files in production
- Use `prisma migrate dev` (not `prisma db push`) for schema changes
- Keep migrations small and focused

### Connection Pooling

**Recommendation: Prisma Accelerate** (for production) OR **PgBouncer** (self-hosted)

| Option | Pros | Cons |
|--------|------|------|
| **Prisma Accelerate** | Managed, global edge caching, connection pooling, no infra | Cost ($$$), vendor lock-in |
| **PgBouncer** (self-hosted) | Free, battle-tested, full control | Self-managed, more setup |
| **Neon Serverless** | Built-in pooling, edge-compatible, free tier | Newer, different connection model |

**For Nornir (self-hosted PostgreSQL)**:
- **Development**: Direct connection (no pooling needed)
- **Production**: **PgBouncer** in transaction mode OR **Neon** if using their Postgres

```typescript
// prisma/schema.prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")           # Direct connection (migrations)
  directUrl = env("DIRECT_DATABASE_URL")   # For Prisma Migrate
}

// .env
DATABASE_URL="postgresql://user:pass@pgbouncer:6432/nornir?pgbouncer=true"
DIRECT_DATABASE_URL="postgresql://user:pass:5432/nornir"
```

**Package**: `@prisma/client` (built-in pooling via Prisma Engine)

### Soft Delete Patterns

**Recommendation**: Middleware-based approach with `@prisma/client` extensions

```typescript
// lib/prisma.ts
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient().$extends({
  query: {
    $allModels: {
      async findMany({ args, query }) {
        args.where = { ...args.where, deletedAt: null };
        return query(args);
      },
      async findFirst({ args, query }) {
        args.where = { ...args.where, deletedAt: null };
        return query(args);
      },
      async findUnique({ args, query }) {
        args.where = { ...args.where, deletedAt: null };
        return query(args);
      },
      async delete({ args, query }) {
        // Convert delete to soft delete (update)
        return query({
          ...args,
          data: { deletedAt: new Date() },
        });
      },
    },
  },
});

export { prisma };
```

**Schema addition**:
```prisma
model Event {
  // ... existing fields
  deletedAt DateTime?  // Soft delete marker

  @@index([userId, deletedAt])
}
```

### Multi-Schema Support

Prisma supports multiple PostgreSQL schemas (e.g., `public`, `urd`, `verdandi`, `skuld`):

```prisma
// prisma/schema.prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
  schemas  = ["public", "urd", "verdandi", "skuld"]
}

model Event {
  // ... fields

  @@schema("verdandi")
}

model Alert {
  // ... fields

  @@schema("skuld")
}
```

**Note**: Multi-schema is useful for logical separation but adds complexity. For Nornir's scale, a single `public` schema with the Urd/Verdandi/Skuld concept in the application layer is simpler.

---

## 3. Vite + React + TypeScript

### Project Structure

**Recommendation: Feature-based structure** (not pages-based)

```
src/
├── app/                    # App-level configuration
│   ├── providers.tsx       # Context providers (Query, Router, Theme)
│   ├── routes.tsx          # Route definitions
│   └── app.tsx             # Root component
├── features/               # Feature modules
│   ├── auth/
│   │   ├── components/     # Feature-specific components
│   │   ├── hooks/          # Feature-specific hooks
│   │   ├── api.ts          # API calls (TanStack Query)
│   │   ├── types.ts        # TypeScript types
│   │   └── index.ts        # Public exports
│   ├── events/
│   │   ├── components/
│   │   │   ├── event-card.tsx
│   │   │   ├── event-list.tsx
│   │   │   └── event-form.tsx
│   │   ├── hooks/
│   │   │   ├── use-events.ts
│   │   │   └── use-create-event.ts
│   │   ├── api.ts
│   │   └── types.ts
│   ├── calendar/
│   └── integrations/
├── components/             # Shared UI components (shadcn/ui)
│   ├── ui/                 # Auto-generated by shadcn
│   └── layout/             # Layout components
├── hooks/                  # Shared custom hooks
├── lib/                    # Utilities
│   ├── api-client.ts       # Axios/fetch wrapper
│   ├── query-client.ts     # TanStack Query config
│   └── utils.ts            # General utilities
└── styles/                 # Global styles
```

**Why feature-based**: Better code organization, easier to find related code, natural code-splitting boundaries, scales with team size.

### State Management

**Recommendation: Zustand** (`zustand` v5+)

| Library | Bundle Size | Learning Curve | DevTools | TypeScript |
|---------|-------------|----------------|----------|------------|
| **Zustand** | ~1.1kb | Low | Redux DevTools | Excellent |
| Jotai | ~1.3kb | Low | DevTools | Excellent |
| Redux Toolkit | ~11kb | Medium | Excellent | Good |
| TanStack Query | ~13kb | Medium | DevTools | Excellent |

**For Nornir**: 
- **Zustand** for client state (UI state, user preferences, auth state)
- **TanStack Query** for server state (events, integrations, alerts)

```typescript
// stores/auth-store.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AuthState {
  user: User | null;
  token: string | null;
  setAuth: (user: User, token: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      setAuth: (user, token) => set({ user, token }),
      logout: () => set({ user: null, token: null }),
    }),
    { name: 'auth-storage' }
  )
);
```

**Packages**: `zustand`, `@tanstack/react-query`

### Routing

**Recommendation: TanStack Router** (`@tanstack/react-router` v1+)

| Router | Type Safety | Bundle Size | File-based | Data Loading |
|--------|-------------|-------------|------------|--------------|
| **TanStack Router** | Full type inference | ~13kb | Optional | Built-in loaders |
| React Router v7 | Partial | ~30kb | Optional | Remix-style |
| Wouter | Minimal | ~2kb | No | No |

**TanStack Router is the best choice for TypeScript-heavy projects in 2026:**
- Full type safety for routes, params, search params
- Built-in data loading (loaders)
- Code splitting
- Search param validation (works with Zod)

```typescript
// routes/__root.tsx
import { createRootRoute, Outlet } from '@tanstack/react-router';

export const Route = createRootRoute({
  component: () => (
    <div>
      <Navbar />
      <Outlet />
    </div>
  ),
});

// routes/_authenticated.tsx
import { createFileRoute, redirect } from '@tanstack/react-router';

export const Route = createFileRoute('/_authenticated')({
  beforeLoad: async () => {
    const { user } = useAuthStore.getState();
    if (!user) throw redirect({ to: '/login' });
  },
});

// routes/_authenticated/events.tsx
import { createFileRoute } from '@tanstack/react-router';

export const Route = createFileRoute('/_authenticated/events')({
  loader: async () => {
    const events = await eventApi.getAll();
    return events;
  },
  component: EventsPage,
});

function EventsPage() {
  const events = Route.useLoaderData();
  return <EventList events={events} />;
}
```

**Packages**: `@tanstack/react-router`, `@tanstack/router-devtools` (dev)

### API Client

**Recommendation: TanStack Query** (`@tanstack/react-query` v5+)

| Client | Features | Bundle Size | TypeScript |
|--------|----------|-------------|------------|
| **TanStack Query** | Caching, refetching, mutations, infinite queries | ~13kb | Excellent |
| SWR | Simpler, stale-while-revalidate | ~4kb | Good |
| Axios + React Query | Full HTTP client | ~30kb combined | Good |

**TanStack Query is the industry standard for 2026:**
- Automatic caching and background refetching
- Optimistic updates
- Infinite scrolling
- Window focus refetching
- Excellent TypeScript support

```typescript
// features/events/api.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api-client';

export const eventKeys = {
  all: ['events'] as const,
  lists: () => [...eventKeys.all, 'list'] as const,
  list: (filters: EventFilters) => [...eventKeys.lists(), filters] as const,
  details: () => [...eventKeys.all, 'detail'] as const,
  detail: (id: string) => [...eventKeys.details(), id] as const,
};

export function useEvents(filters?: EventFilters) {
  return useQuery({
    queryKey: eventKeys.list(filters ?? {}),
    queryFn: () => apiClient.get('/events', { params: filters }),
  });
}

export function useCreateEvent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateEventInput) => apiClient.post('/events', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: eventKeys.all });
    },
  });
}
```

**Packages**: `@tanstack/react-query`, `@tanstack/react-query-devtools` (dev), `axios` or native `fetch`

### UI Library

**Recommendation: shadcn/ui + Tailwind CSS**

| Library | Bundle Size | Customization | Components | DX |
|---------|-------------|---------------|------------|-----|
| **shadcn/ui** | ~0kb (copy-paste) | Full control | 50+ | Excellent |
| MUI | ~150kb | Theme-based | 100+ | Good |
| Chakra UI | ~100kb | Theme-based | 70+ | Good |
| Radix + Tailwind | ~30kb | Full control | 30+ | Excellent |

**shadcn/ui is the best choice for 2026:**
- **Not a dependency** - you own the code
- Built on Radix UI primitives (accessible)
- Styled with Tailwind CSS
- Fully customizable
- Copy-paste components into your project
- Excellent TypeScript support

```bash
# Initialize shadcn/ui
npx shadcn@latest init

# Add components as needed
npx shadcn@latest add button card dialog form input select table
```

**Packages**: `tailwindcss`, `@radix-ui/react-*` (auto-installed), `class-variance-authority`, `clsx`, `tailwind-merge`

```typescript
// Example shadcn/ui component usage
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Calendar } from '@/components/ui/calendar';

export function EventCard({ event }: { event: Event }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{event.title}</CardTitle>
      </CardHeader>
      <CardContent>
        <Calendar mode="single" selected={event.startTime} />
        <Button variant="outline">View Details</Button>
      </CardContent>
    </Card>
  );
}
```

---

## Summary: Recommended Package List

### Backend (Express + TypeScript)
```json
{
  "dependencies": {
    "express": "^5.0.0",
    "zod": "^3.23.0",
    "pino": "^9.0.0",
    "pino-http": "^10.0.0",
    "jsonwebtoken": "^9.0.0",
    "@prisma/client": "^6.0.0",
    "helmet": "^8.0.0",
    "cors": "^2.8.5",
    "express-rate-limit": "^7.0.0"
  },
  "devDependencies": {
    "typescript": "^5.6.0",
    "@types/express": "^5.0.0",
    "@types/jsonwebtoken": "^9.0.0",
    "prisma": "^6.0.0",
    "pino-pretty": "^11.0.0",
    "tsx": "^4.0.0",
    "vitest": "^2.0.0"
  }
}
```

### Frontend (Vite + React + TypeScript)
```json
{
  "dependencies": {
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "@tanstack/react-router": "^1.0.0",
    "@tanstack/react-query": "^5.0.0",
    "zustand": "^5.0.0",
    "axios": "^1.7.0",
    "tailwindcss": "^4.0.0",
    "class-variance-authority": "^0.7.0",
    "clsx": "^2.1.0",
    "tailwind-merge": "^2.5.0",
    "lucide-react": "^0.400.0"
  },
  "devDependencies": {
    "typescript": "^5.6.0",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "vite": "^6.0.0",
    "@vitejs/plugin-react": "^4.0.0",
    "@tanstack/router-devtools": "^1.0.0",
    "@tanstack/react-query-devtools": "^5.0.0"
  }
}
```

### Key Version Notes (2026)
- **Express 5**: Released with better TypeScript support, async error handling
- **Prisma 6**: Improved performance, better edge support
- **React 19**: Server components (optional), improved hooks
- **TanStack Router v1**: Stable release with full type safety
- **Vite 6**: Faster builds, improved DX
- **Tailwind CSS v4**: New engine, faster, CSS-first configuration

---

## Architecture Decisions for Nornir

Based on this research, here are the specific recommendations for Nornir:

1. **Use Zod for validation** - TypeScript-first, works with TanStack Router search params
2. **Use Pino for logging** - Fastest, structured JSON, excellent for production
3. **Use Prisma with soft delete middleware** - Clean pattern, TypeScript-native
4. **Use PgBouncer for connection pooling** - Self-hosted, battle-tested
5. **Use TanStack Router** - Full type safety for routes and search params
6. **Use TanStack Query** - Industry standard for server state management
7. **Use Zustand** - Lightweight for client state (auth, UI preferences)
8. **Use shadcn/ui** - Own the code, accessible, customizable

### Specific to Nornir's Domain Model (Urd/Verdandi/Skuld)

The Prisma schema maps directly to the three temporal dimensions:
- **Urd (Past)**: `Event` with `status: COMPLETED`, pattern analysis via LLM
- **Verdandi (Present)**: Real-time `Event` tracking, dashboard filters
- **Skuld (Future)**: `Alert` system, proactive notifications, conflict detection

The module structure should mirror this:
```
src/modules/
├── urd/          # Past analysis, summaries, patterns
├── verdandi/     # Current state, real-time updates
├── skuld/        # Future alerts, reminders, predictions
├── integrations/ # Nango integration management
└── auth/         # Authentication, user management
```
