# TPCS - Thepvimol Production Control System

Production control system for managing job orders, materials, molding, warehouse operations, and reporting.

## Project Structure

```
TPCS/
├── apps/
│   ├── frontend/                  # Next.js frontend (port 3000)
│   └── backend/                   # .NET Web API backend (port 5002)
│       ├── Controllers/           # API endpoints
│       ├── DataAccess/
│       │   ├── Context/           # AppDbContext (scaffolded from DB)
│       │   ├── Entities/          # Entity classes (scaffolded from DB)
│       │   └── Repositories/     # Generic repository + Unit of Work
│       ├── Business/
│       │   ├── Interfaces/        # Service contracts
│       │   └── Services/          # Business logic implementations
│       ├── DTOs/                  # Data transfer objects
│       ├── Extensions/            # DI registration helpers
│       └── Middleware/
└── prototype/                     # UI/feature reference prototype
```

## Getting Started

### Prerequisites

- Node.js 18+
- .NET SDK 8+ (or latest)
- MySQL 8

### Database Setup

1. Create a MySQL database named `tpcs`
2. Update the connection string in `apps/backend/appsettings.Development.json` (gitignored):

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=192.168.1.11;Port=3306;Database=tpcs;User=root;Password=YOUR_PASSWORD;charset=utf8mb4;"
  }
}
```

### Update DbContext When MySQL Schema Changes

The backend uses **EF Core DB-First** — entities and DbContext are scaffolded from the physical MySQL database, not maintained by hand.

When tables, columns, or relationships change in MySQL, re-run the scaffold command from `apps/backend/`:

```bash
cd apps/backend

dotnet ef dbcontext scaffold \
  "Server=192.168.1.11;Port=3306;Database=tpcs;User=root;Password=YOUR_PASSWORD;charset=utf8mb4;" \
  "Pomelo.EntityFrameworkCore.MySql" \
  --output-dir DataAccess/Entities \
  --context-dir DataAccess/Context \
  --context AppDbContext \
  --namespace TPCS.Api.DataAccess.Entities \
  --context-namespace TPCS.Api.DataAccess.Context \
  --no-onconfiguring --force
```

| Flag | Purpose |
|---|---|
| `--output-dir DataAccess/Entities` | Where entity classes are generated |
| `--context-dir DataAccess/Context` | Where AppDbContext is generated |
| `--namespace` / `--context-namespace` | C# namespaces for generated code |
| `--no-onconfiguring` | Keeps connection string in Program.cs, not in DbContext |
| `--force` | Overwrites existing generated files |

To scaffold only specific tables, add `--table` flags:

```bash
dotnet ef dbcontext scaffold "..." "Pomelo.EntityFrameworkCore.MySql" \
  ... \
  --table app_user --table app_role
```

**After scaffolding:**
1. Run `dotnet build` to verify compilation
2. Check for breaking changes in entity properties used by repositories or services
3. Update DTOs and business logic if column types or relationships changed

### Frontend

```bash
cd apps/frontend
npm install
npm run dev
```

Opens at http://localhost:3000

### Backend

```bash
cd apps/backend
dotnet run
```

Opens at http://localhost:5002
- Swagger UI: http://localhost:5002/swagger
- Health check: http://localhost:5002/api/health

## Modules

| Module | Description |
|--------|-------------|
| Dashboard | System overview |
| Production > Job Orders | Job order management |
| Production > Materials List | Materials tracking |
| Production > Molding | Molding operations |
| Production > Write-off | Write-off management |
| Production > Unpack | Unpack operations |
| Warehouse | Warehouse management |
| Reports | System reports |
| Permission > Staff | Staff management |
| Permission > Users | User management |
| Permission > Roles | Role management |
| Master Data > Machines | Machine master data |
| Master Data > Item Pack Size | Pack size master data |

## Tech Stack

- **Frontend**: Next.js, React, Tailwind CSS, TypeScript
- **Backend**: .NET Web API, Entity Framework Core
- **Database**: MySQL 8 (via Pomelo.EntityFrameworkCore.MySql)
- **Auth**: JWT Bearer (ready for implementation)
