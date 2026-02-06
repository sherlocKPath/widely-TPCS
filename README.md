# TPCS - Thepvimol Production Control System

Production control system for managing job orders, materials, molding, warehouse operations, and reporting.

## Project Structure

```
TPCS/
├── apps/
│   ├── frontend/          # Next.js frontend (port 3000)
│   └── backend/           # .NET Web API backend (port 5002)
└── prototype/             # UI/feature reference prototype
```

## Getting Started

### Prerequisites

- Node.js 18+
- .NET SDK 8+ (or latest)
- MySQL 8

### Database Setup

1. Create a MySQL database named `tpcs`
2. Update the connection string in `apps/backend/appsettings.json`:

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=localhost;Port=3306;Database=tpcs;User=root;Password=YOUR_PASSWORD;"
  }
}
```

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
