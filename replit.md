# Hala AI - Agent Management Dashboard

## Overview

Hala AI is a full-stack AI Agent Management Dashboard built as a React Native (Expo) mobile/web application with an Express.js backend. It allows users to manage AI agents (chatbots/assistants), configure their personality prompts via markdown files (SOUL.md, USER.md, TOOLS.md), manage API keys for various AI providers, and monitor usage through a dashboard. The app features a dark-mode glassmorphism UI aesthetic with animations and supports web, iOS, and Android platforms.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend (Expo / React Native)

- **Framework**: Expo SDK 54 with expo-router (file-based routing, v6) using the App Router pattern
- **Language**: TypeScript with strict mode
- **Navigation**: Tab-based layout at `app/(tabs)/` with four tabs: Dashboard (index), Agents, API Keys, Settings. Plus a dynamic route `app/agent/[id]` for agent detail/editor and a `login` screen
- **Styling**: React Native StyleSheet with a custom color constants system (`constants/colors.ts`). Dark mode is the default and primary theme. Glassmorphism effects using `expo-blur`, `expo-linear-gradient`, and semi-transparent backgrounds
- **Animations**: `react-native-reanimated` for micro-interactions (scale on press, fade-in animations)
- **State Management**: React Context API (`lib/data-context.tsx`) for global app state including agents, prompts, API keys, activities, and auth state. Data is persisted to `AsyncStorage` on the client side with seed data for initial load
- **Data Fetching Infrastructure**: TanStack React Query is set up (`lib/query-client.ts`) with helpers for API requests, but currently the app uses local state via Context + AsyncStorage rather than server API calls
- **Fonts**: Inter font family via `@expo-google-fonts/inter`
- **Auth Flow**: Simple email/password login stored in AsyncStorage. `AuthRedirect` component in root layout handles redirecting unauthenticated users to `/login` and authenticated users away from login

### Backend (Express.js)

- **Framework**: Express v5 running on Node.js
- **Entry**: `server/index.ts` - sets up CORS (supporting Replit domains and localhost), serves static files for production web builds
- **Routes**: `server/routes.ts` - currently a skeleton with no API routes implemented; routes should be prefixed with `/api`
- **Storage**: `server/storage.ts` - defines an `IStorage` interface and `MemStorage` in-memory implementation for users. This is a placeholder ready to be extended
- **Build**: Server is bundled with esbuild for production (`server:build` script)

### Database

- **ORM**: Drizzle ORM with PostgreSQL dialect
- **Schema**: `shared/schema.ts` - currently only has a `users` table with `id` (UUID), `username`, and `password` fields. Uses `drizzle-zod` for insert schema validation
- **Config**: `drizzle.config.ts` reads `DATABASE_URL` environment variable. Migrations output to `./migrations`
- **Push command**: `npm run db:push` uses drizzle-kit to push schema to the database
- **Note**: The database schema is minimal. The frontend data model (agents, prompts, API keys, activities) exists only in `lib/types.ts` and `lib/data-context.tsx` using AsyncStorage. These models have NOT yet been added to the database schema and would need Drizzle table definitions to become server-side persistent

### Key Design Patterns

- **Shared code**: The `shared/` directory contains schema definitions shared between frontend and backend via path aliases (`@shared/*`)
- **Path aliases**: `@/*` maps to project root, `@shared/*` maps to `./shared/*`
- **Sidebar**: Implemented as an overlay component managed by `SidebarProvider` context, not native drawer navigation
- **Component architecture**: Reusable UI components in `components/` (GlassCard, StatCard, AgentCard, ScreenHeader, Sidebar, ErrorBoundary)
- **Seed data**: `lib/seed-data.ts` provides initial demo data for agents, prompts, API keys, and activities

### Development & Deployment

- **Dev mode**: Two processes needed - `npm run expo:dev` for the Expo dev server and `npm run server:dev` for the Express backend
- **Production**: `expo:static:build` creates a static web bundle, `server:build` bundles the server, `server:prod` runs production
- **Platform**: Primarily targets web on Replit, but configured for iOS and Android with proper native settings
- **Patch-package**: `postinstall` runs `patch-package` for any patched dependencies

## External Dependencies

### Core Runtime
- **Expo SDK 54**: Mobile/web application framework
- **React 19.1.0** / **React Native 0.81.5**: UI framework
- **Express 5**: Backend HTTP server

### Database & ORM
- **PostgreSQL**: Database (via Replit's provisioned `DATABASE_URL`)
- **Drizzle ORM** + **drizzle-kit**: Schema management and queries
- **pg**: PostgreSQL client for Node.js

### AI Provider Integrations (Configured in UI, not yet implemented server-side)
- **OpenAI**: API key management in the Keys tab
- **Anthropic**: API key management in the Keys tab
- **Google AI**: API key management in the Keys tab
- **Custom providers**: Supported via the Keys tab

### Key NPM Packages
- **@tanstack/react-query**: Server state management (infrastructure ready, not actively used)
- **expo-router**: File-based routing
- **react-native-reanimated**: Animations
- **react-native-gesture-handler**: Touch handling
- **expo-linear-gradient**: Gradient backgrounds
- **expo-haptics**: Haptic feedback on native platforms
- **expo-secure-store**: Secure storage capability
- **@react-native-async-storage/async-storage**: Client-side data persistence
- **zod**: Schema validation (via drizzle-zod)
- **http-proxy-middleware**: Dev proxy setup
- **esbuild**: Server bundling for production