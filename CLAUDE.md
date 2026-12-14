# CLAUDE.md

## Project: Industrial Vendor & Material Journey Management System

Refer to [AGENTS.md](file:///c:/Users/saira/OneDrive/KYC/AGENTS.md) for permanent development, architecture, domain invariants, and code quality rules.

### Quick Commands
- `npm run dev`: Launch local development server on port 3000
- `npm run build`: Production build and Next.js static/dynamic verification
- `npm run test`: Run automated Vitest test suite
- `npm run lint`: Lint TypeScript and React source code

### Architectural Priorities
- Maintain exact domain relationships: Vendors have multiple Material Lines across multiple Purchase Orders.
- Two distinct, polished portals: ABB Operations Command Center and Vendor Portal.
- Safe Excel import with `PO No + Item + Material` matching and conflict resolution.
- Configurable workflow engine with strict role-based state progression.
