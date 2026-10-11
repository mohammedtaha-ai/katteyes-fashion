# Katteyes Admin Phase 1C — Dashboard Overview (`/admin`) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transform the root administration route `/admin` (which currently redirects to `/admin/products`) into a luxury, enterprise-grade business overview dashboard displaying real-time business KPIs, 30-day sales revenue time-series, order status breakdown, top-selling products, and a recent orders feed with status badges and deep links.

**Architecture:**
- **Backend (Laravel 11 in `api/`):** Expand `DashboardController@stats` to return aggregated business analytics (KPIs, 30-day sales trend, order status distribution, top products, and recent orders) with Redis caching.
- **Frontend (React 19 + TypeScript in `web/`):** Build modular dashboard components in `web/src/components/admin/dashboard/` utilizing Phase 1A primitives (`Card`, `Badge`, `Table`, `Chart` with Recharts v3, `Skeleton`).
- **Strict i18n Architecture:** 100% of labels, titles, table headers, and status texts are defined in `web/src/locales/ar/admin.ts` (`adminDict.dashboard.*`). Zero hardcoded UI strings in JSX.
- **Strict Docker Tooling:** All tests and builds executed inside Docker containers (`api` and `web`).

**Tech Stack:** Laravel 11, PHP 8.3, MySQL 8.4, React 19, TypeScript, TanStack Query v5, Recharts v3, Lucide React, Vitest, Pest/PHPUnit.

---

## Global Constraints & Conventions

- **ALL tooling inside Docker:**
  - Backend: `docker compose exec -T api php artisan test ...`
  - Frontend: `docker compose exec -T web npm test -- ... --run`, `docker compose exec -T web npm run lint`, `docker compose exec -T web npm run build`.
- **Zero Hardcoded UI Strings (i18n-Ready Dictionary):**
  - All text in components MUST be sourced from `adminDict.dashboard.*` (`web/src/locales/admin.ts`).
  - No Arabic text hardcoded directly in JSX.
- **Strict Naming Conventions:**
  - React components: `PascalCase` (`DashboardKPISection.tsx`, `SalesOverviewChart.tsx`, `AdminDashboardPage.tsx`).
  - API and Query files: `kebab-case` (`dashboard.api.ts`, `use-dashboard.ts`).
  - Types: `types/dashboard.ts`.
- **Semantic Tokens Exclusively:**
  - Use `bg-card`, `text-card-foreground`, `border-border`, `bg-muted`, `bg-primary`, `text-primary`, `bg-success`, `bg-destructive`, etc.
  - Zero hardcoded colors (`amber-600`, `zinc-900`).
- **Format Currency:** Use `formatCurrency(amount)` from `@/lib/utils` which produces localized Yemeni Rial (`YER`) formatting.
- **Triple-Wrap Response Access:** AxiosResponse → Resource/Data → Entity (`res?.data?.data`).

---

## Plan Tasks

### Task 1: Backend Dashboard Stats API Enhancement (`api/`)

**Files:**
- Modify: `api/app/Http/Controllers/Api/V1/Admin/DashboardController.php`
- Modify: `api/tests/Feature/Admin/DashboardStatsTest.php`

**Interfaces:**
- Produces: `GET /api/v1/admin/dashboard/stats` returning:
  ```json
  {
    "data": {
      "kpis": {
        "revenue_total": 125000.00,
        "orders_total": 45,
        "orders_new": 6,
        "products_active": 24,
        "categories_total": 8
      },
      "sales_trend": [
        { "date": "2026-09-11", "revenue": 12000.00, "orders": 3 }
      ],
      "status_distribution": {
        "new": 6,
        "confirmed": 12,
        "shipped": 15,
        "delivered": 10,
        "cancelled": 2
      },
      "top_products": [
        { "id": 1, "name": "فستان سهرة مخملي", "total_sold": 18, "revenue": 63000.00 }
      ],
      "recent_orders": [
        {
          "order_number": "ORD-12345",
          "customer_name": "سارة أحمد",
          "total": 3500.00,
          "currency": "YER",
          "status": "new",
          "created_at": "2026-10-10T14:30:00Z"
        }
      ]
    }
  }
  ```

- [ ] **Step 1: Write backend tests for expanded dashboard stats**

Update `api/tests/Feature/Admin/DashboardStatsTest.php` to assert:
- `data.kpis` (`revenue_total`, `orders_total`, `orders_new`, `products_active`, `categories_total`).
- `data.sales_trend` structure (list of items with `date`, `revenue`, `orders`).
- `data.status_distribution` (counts for `new`, `confirmed`, `shipped`, `delivered`, `cancelled`).
- `data.top_products` (items with `id`, `name`, `total_sold`, `revenue`).
- `data.recent_orders` (latest orders sorted by `created_at` desc).
- Unauthenticated access returns 401 Unauthorized.

- [ ] **Step 2: Run test in Docker to confirm it fails**

Run: `docker compose exec -T api php artisan test --filter=DashboardStatsTest`
Expected: FAIL

- [ ] **Step 3: Implement expanded stats aggregation in `DashboardController.php`**

Update `api/app/Http/Controllers/Api/V1/Admin/DashboardController.php`:
- Compute `revenue_total` as sum of `total` for non-cancelled orders.
- Group orders by date for the last 30 days (`sales_trend`).
- Group orders count by `status` (`status_distribution`).
- Query top 5 selling products by summing `order_items.quantity` joined with `products`.
- Fetch latest 5 orders (`order_number`, `customer_name`, `total`, `currency`, `status`, `created_at`).
- Keep cached for 60 seconds (or invalidate on order change).

- [ ] **Step 4: Run test in Docker to confirm it passes**

Run: `docker compose exec -T api php artisan test --filter=DashboardStatsTest`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add api/app/Http/Controllers/Api/V1/Admin/DashboardController.php api/tests/Feature/Admin/DashboardStatsTest.php
git commit -m "feat(api): expand admin dashboard stats with revenue, sales trend, status distribution, and recent orders"
```

---

### Task 2: Frontend Data Contract, Types & i18n Localization Dictionary (`web/`)

**Files:**
- Modify: `web/src/locales/ar/admin.ts`
- Create: `web/src/types/dashboard.ts`
- Create: `web/src/api/dashboard.api.ts`
- Create: `web/src/queries/use-dashboard.ts`
- Modify: `web/src/__tests__/mocks/handlers.ts`
- Test: `web/src/__tests__/queries/use-dashboard.test.tsx`

**Interfaces:**
- Produces:
  - `adminDict.dashboard`: Arabic translations for stats titles, charts, table columns, and empty states.
  - TypeScript types: `DashboardStatsData`, `DashboardKPIs`, `SalesTrendPoint`, `OrderStatusCount`, `TopProductItem`, `RecentOrderSummary`.
  - `dashboardApi.getStats()`
  - `useAdminDashboardStats()` hook.

- [ ] **Step 1: Write test for dashboard query hook**

Create `web/src/__tests__/queries/use-dashboard.test.tsx` testing that `useAdminDashboardStats` fetches dashboard statistics and unwraps the payload cleanly.

- [ ] **Step 2: Run test in Docker to confirm it fails**

Run: `docker compose exec -T web npm test -- src/__tests__/queries/use-dashboard.test.tsx --run`
Expected: FAIL

- [ ] **Step 3: Add `dashboard` section to `web/src/locales/ar/admin.ts`**

Add complete dictionary keys for:
- Page header: `title`, `subtitle`, `refreshBtn`.
- KPI cards: `totalRevenue`, `totalOrders`, `activeProducts`, `categories`, `newOrdersBadge`.
- Charts: `salesOverviewTitle`, `salesOverviewDesc`, `revenueLabel`, `ordersLabel`, `statusDistributionTitle`, `statusDistributionDesc`.
- Top Products: `topProductsTitle`, `topProductsDesc`, `unitsSold`, `rank`.
- Recent Orders: `recentOrdersTitle`, `recentOrdersDesc`, `viewAll`, columns: `orderNumber`, `customer`, `status`, `total`, `date`.
- Status names in Arabic: `statusNew`, `statusConfirmed`, `statusShipped`, `statusDelivered`, `statusCancelled`.
- Empty states: `noRecentOrders`, `noTopProducts`.

- [ ] **Step 4: Create types, API client, and Query hook**

- `web/src/types/dashboard.ts`: Strong interfaces matching the API payload.
- `web/src/api/dashboard.api.ts`: `dashboardApi.getStats()` using `apiClient.get('/admin/dashboard/stats')`.
- `web/src/queries/use-dashboard.ts`: `useAdminDashboardStats()` using `useQuery` with `queryKey: ['admin', 'dashboard', 'stats']`.
- `web/src/__tests__/mocks/handlers.ts`: Add `http.get('*/api/v1/admin/dashboard/stats', ...)` handler.

- [ ] **Step 5: Run test in Docker to confirm it passes**

Run: `docker compose exec -T web npm test -- src/__tests__/queries/use-dashboard.test.tsx --run`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add web/src/locales/ar/admin.ts web/src/types/dashboard.ts web/src/api/dashboard.api.ts web/src/queries/use-dashboard.ts web/src/__tests__/mocks/handlers.ts web/src/__tests__/queries/use-dashboard.test.tsx
git commit -m "feat(admin): add dashboard data contract, api client, query hook, and i18n dictionary"
```

---

### Task 3: Dashboard KPI & Chart Widgets (`web/`)

**Files:**
- Create: `web/src/components/admin/dashboard/DashboardKPISection.tsx`
- Create: `web/src/components/admin/dashboard/SalesOverviewChart.tsx`
- Create: `web/src/components/admin/dashboard/OrderStatusChart.tsx`
- Test: `web/src/__tests__/components/admin/dashboard/dashboard-widgets.test.tsx`

**Interfaces:**
- Consumes: `adminDict.dashboard`, Phase 1A `Card`, `Badge`, `Chart` (Recharts v3), `formatCurrency`.
- Produces:
  - `<DashboardKPISection kpis={data.kpis} />`
  - `<SalesOverviewChart trend={data.sales_trend} />`
  - `<OrderStatusChart distribution={data.status_distribution} />`

- [ ] **Step 1: Write test for dashboard widgets**

Create `web/src/__tests__/components/admin/dashboard/dashboard-widgets.test.tsx` verifying:
- `DashboardKPISection` renders formatted currency, orders count, and active products using `adminDict`.
- `SalesOverviewChart` mounts Recharts container with revenue and orders lines/areas.
- `OrderStatusChart` renders order status distribution.

- [ ] **Step 2: Run test in Docker to confirm it fails**

Run: `docker compose exec -T web npm test -- src/__tests__/components/admin/dashboard/dashboard-widgets.test.tsx --run`
Expected: FAIL

- [ ] **Step 3: Implement `DashboardKPISection.tsx`**

- 4 stat cards in a responsive grid (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4`).
- Icons: `DollarSign` (or `Coins`), `ShoppingCart`, `Package`, `FolderTree`.
- Clean semantic styling with subtle icon backgrounds (`bg-primary/10`, `text-primary`, etc.).
- Badge showing `orders_new` highlight.

- [ ] **Step 4: Implement `SalesOverviewChart.tsx`**

- Recharts v3 AreaChart with Gradient fill under `revenue` and secondary line for `orders`.
- X-Axis formatted date, Y-Axis currency formatting.
- `ChartContainer` with shadcn tooltip customization.

- [ ] **Step 5: Implement `OrderStatusChart.tsx`**

- BarChart or Donut showing status breakdown (`new`, `confirmed`, `shipped`, `delivered`, `cancelled`).
- Semantic colors for each status (`destructive`, `warning`, `info`, `success`).

- [ ] **Step 6: Run test in Docker to confirm it passes**

Run: `docker compose exec -T web npm test -- src/__tests__/components/admin/dashboard/dashboard-widgets.test.tsx --run`
Expected: PASS

- [ ] **Step 7: Commit**

```bash
git add web/src/components/admin/dashboard/DashboardKPISection.tsx web/src/components/admin/dashboard/SalesOverviewChart.tsx web/src/components/admin/dashboard/OrderStatusChart.tsx web/src/__tests__/components/admin/dashboard/dashboard-widgets.test.tsx
git commit -m "feat(admin): implement DashboardKPISection, SalesOverviewChart, and OrderStatusChart widgets"
```

---

### Task 4: Top Products & Recent Orders Widgets (`web/`)

**Files:**
- Create: `web/src/components/admin/dashboard/TopProductsWidget.tsx`
- Create: `web/src/components/admin/dashboard/RecentOrdersTable.tsx`
- Test: `web/src/__tests__/components/admin/dashboard/dashboard-tables.test.tsx`

**Interfaces:**
- Consumes: `adminDict.dashboard`, Phase 1A `Card`, `Table`, `Badge`, `Button`, `formatCurrency`.
- Produces:
  - `<TopProductsWidget products={data.top_products} />`
  - `<RecentOrdersTable orders={data.recent_orders} />`

- [ ] **Step 1: Write test for top products and recent orders**

Create `web/src/__tests__/components/admin/dashboard/dashboard-tables.test.tsx` verifying:
- `TopProductsWidget` renders rank numbers, product names, quantities sold, and formatted revenue.
- `RecentOrdersTable` renders order numbers, customer names, status badges (`Badge` with status variants), and deep-link buttons (`/admin/orders/:orderNumber`).

- [ ] **Step 2: Run test in Docker to confirm it fails**

Run: `docker compose exec -T web npm test -- src/__tests__/components/admin/dashboard/dashboard-tables.test.tsx --run`
Expected: FAIL

- [ ] **Step 3: Implement `TopProductsWidget.tsx`**

- List of top 5 selling items with rank badges (1, 2, 3 in gold/accent tones).
- Display units sold count and formatted revenue.
- Empty state if no items sold yet.

- [ ] **Step 4: Implement `RecentOrdersTable.tsx`**

- Compact luxury table with `TableHeader`, `TableBody`, `TableRow`, `TableCell`.
- Status mapping to semantic `Badge` variants (`new` → `default`/`info`, `confirmed` → `secondary`, `shipped` → `info`, `delivered` → `success`, `cancelled` → `destructive`).
- Deep-link button to order details page.
- "View All Orders" button linking to `/admin/orders`.

- [ ] **Step 5: Run test in Docker to confirm it passes**

Run: `docker compose exec -T web npm test -- src/__tests__/components/admin/dashboard/dashboard-tables.test.tsx --run`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add web/src/components/admin/dashboard/TopProductsWidget.tsx web/src/components/admin/dashboard/RecentOrdersTable.tsx web/src/__tests__/components/admin/dashboard/dashboard-tables.test.tsx
git commit -m "feat(admin): implement TopProductsWidget and RecentOrdersTable widgets"
```

---

### Task 5: Dashboard Overview Page Assembly & Route Integration (`web/`)

**Files:**
- Create: `web/src/pages/admin/AdminDashboardPage.tsx`
- Modify: `web/src/routes.tsx`
- Test: `web/src/__tests__/pages/admin/AdminDashboardPage.test.tsx`

**Interfaces:**
- Consumes: `useAdminDashboardStats`, `DashboardKPISection`, `SalesOverviewChart`, `OrderStatusChart`, `TopProductsWidget`, `RecentOrdersTable`, `Skeleton`.
- Produces: Complete `<AdminDashboardPage />` mounted at `/admin` index route.

- [ ] **Step 1: Write integration test for AdminDashboardPage**

Create `web/src/__tests__/pages/admin/AdminDashboardPage.test.tsx` verifying:
- Loading skeleton displayed while query is pending.
- Renders page title and all sections when data loads from MSW.
- Error state with retry button if query fails.

- [ ] **Step 2: Run test in Docker to confirm it fails**

Run: `docker compose exec -T web npm test -- src/__tests__/pages/admin/AdminDashboardPage.test.tsx --run`
Expected: FAIL

- [ ] **Step 3: Implement `AdminDashboardPage.tsx`**

- Page header with title (`adminDict.dashboard.title`), subtitle (`adminDict.dashboard.subtitle`), and refresh button.
- Skeleton loading placeholder grid when `isLoading`.
- Grid arrangement:
  - Top: `<DashboardKPISection />`
  - Middle: 2-column grid (`SalesOverviewChart` 2/3 width, `OrderStatusChart` 1/3 width).
  - Bottom: 2-column grid (`RecentOrdersTable` 2/3 width, `TopProductsWidget` 1/3 width).

- [ ] **Step 4: Update `web/src/routes.tsx`**

Replace:
```tsx
<Route index element={<Navigate to="/admin/products" replace />} />
```
with:
```tsx
<Route index element={<AdminDashboardPage />} />
```

- [ ] **Step 5: Run test in Docker to confirm it passes**

Run: `docker compose exec -T web npm test -- src/__tests__/pages/admin/AdminDashboardPage.test.tsx --run`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add web/src/pages/admin/AdminDashboardPage.tsx web/src/routes.tsx web/src/__tests__/pages/admin/AdminDashboardPage.test.tsx
git commit -m "feat(admin): assemble AdminDashboardPage and bind index admin route"
```

---

### Task 6: Non-Regression & Verification Gate

**Files:**
- Modify/Verify: Full repository

- [ ] **Step 1: Run all backend tests in Docker**

Run: `docker compose exec -T api php artisan test`
Expected: All backend tests pass (0 failures).

- [ ] **Step 2: Run frontend linter in Docker**

Run: `docker compose exec -T web npm run lint`
Expected: 0 errors across all files.

- [ ] **Step 3: Run all frontend unit and integration tests in Docker**

Run: `docker compose exec -T web npm test -- --run`
Expected: 55+ test files pass, 185+ tests pass (0 failures).

- [ ] **Step 4: Run production build and type checking in Docker**

Run: `docker compose exec -T web npm run build`
Expected: `tsc -b && vite build` completes with exit code 0.

- [ ] **Step 5: Append roadmap functions to `docs/codebase/roadmap/functions.md`**

Register all newly created components, hooks, and API endpoints.

- [ ] **Step 6: Commit and Tag milestone completion**

```bash
git add docs/codebase/roadmap/functions.md
git commit -m "docs(roadmap): register Phase 1C dashboard components and api endpoints"
git tag admin-phase-1c-complete
```
