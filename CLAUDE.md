# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

TPCS (Thepvimol Production Control System) is a monorepo with a Next.js frontend and .NET Web API backend. The prototype at `/prototype/` serves as the UI/feature reference.

## Commands

### Frontend (apps/frontend)
```bash
npm run dev          # Start dev server (port 3000)
npm run build        # Production build
npm run lint         # ESLint check
```

### Backend (apps/backend)
```bash
dotnet run           # Start API server (port 5002)
dotnet build         # Build project
dotnet ef migrations add <Name>   # Add EF Core migration
dotnet ef database update         # Apply migrations

# Scaffold entities from MySQL (DB-First) — re-run after DB schema changes
dotnet ef dbcontext scaffold \
  "Server=192.168.1.11;Port=3306;Database=tpcs;User=root;Password=Widely123!;charset=utf8mb4;" \
  "Pomelo.EntityFrameworkCore.MySql" \
  --output-dir DataAccess/Entities \
  --context-dir DataAccess/Context \
  --context AppDbContext \
  --namespace TPCS.Api.DataAccess.Entities \
  --context-namespace TPCS.Api.DataAccess.Context \
  --no-onconfiguring --force
```

## Architecture

### Frontend
- **Next.js 16** with App Router, React 19, Tailwind CSS v4, TypeScript
- **Route groups**: `(admin)` has sidebar+header layout; `(full-width-pages)` is for auth/error pages without sidebar
- **Path alias**: `@/*` maps to `./src/*`
- **State management**: React Context only — `SidebarContext` (sidebar expand/collapse/mobile) and `ThemeContext` (light/dark with localStorage persistence)
- **Sidebar navigation**: Defined inline as `navItems` and `othersItems` arrays in `src/layout/AppSidebar.tsx` — add new pages by adding entries there and creating the corresponding route
- **Placeholder page pattern**: Uses `PageBreadcrumb` component + centered card with title. See any page under `src/app/(admin)/` for the template
- **Tailwind theme**: Custom colors, breakpoints, and typography defined via `@theme` block in `src/app/globals.css`
- **Icons**: 60+ SVG icons exported from `src/icons/index.tsx`, imported as React components via @svgr/webpack

### Backend
- **.NET 10** Web API with controllers pattern
- **Database**: MySQL 8 via Pomelo.EntityFrameworkCore.MySql (DB-First)
- **DbContext**: `DataAccess/Context/AppDbContext.cs` — scaffolded from MySQL
- **Entities**: `DataAccess/Entities/` — scaffolded entity classes
- **Repository pattern**: `IGenericRepository<T>` + `IUnitOfWork` in `DataAccess/Repositories/`
- **Business layer**: `Business/Interfaces/` + `Business/Services/`
- **DTOs**: `DTOs/Common/` — `ApiResponse<T>`, `PaginatedResult<T>`
- **DI registration**: `Extensions/ServiceCollectionExtensions.cs`
- **CORS**: Configured to allow `http://localhost:3000`
- **Swagger**: Available at `/swagger` in development
- **Project structure**: Controllers/, DataAccess/, Business/, DTOs/, Extensions/, Middleware/
- **Connection string**: In `appsettings.json` (dev overrides in gitignored `appsettings.Development.json`)

### TPCS Modules
Dashboard, Production (Job Orders, Materials, Molding, Write-off, Unpack), Warehouse, Reports, Permission (Staff, Users, Roles), Master Data (Machines, Item Pack Size)
