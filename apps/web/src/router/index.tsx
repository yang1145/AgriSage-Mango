import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from '@/layouts/AppLayout'
import { AuthLayout } from '@/layouts/AuthLayout'
import { RequireAuth } from '@/router/RequireAuth'
import { LoginPage } from '@/pages/LoginPage'
import { OverviewPage } from '@/pages/OverviewPage'
import { PlotsPage } from '@/pages/PlotsPage'
import { PlotDetailPage } from '@/pages/PlotDetailPage'
import { TreesPage } from '@/pages/TreesPage'
import { SeasonsPage } from '@/pages/SeasonsPage'
import { FarmWorksPage } from '@/pages/FarmWorksPage'
import { DictionaryPage } from '@/pages/DictionaryPage'
import { MediaPage } from '@/pages/MediaPage'
import { ImportExportPage } from '@/pages/ImportExportPage'
import { SettingsPage } from '@/pages/SettingsPage'
import { AnalyticsDashboardPage } from '@/pages/AnalyticsDashboardPage'
import { AnalyticsRisksPage } from '@/pages/AnalyticsRisksPage'
import { AnalyticsCalendarPage } from '@/pages/AnalyticsCalendarPage'
import { AnalyticsAdvicePage } from '@/pages/AnalyticsAdvicePage'
import { AnalyticsWeatherPage } from '@/pages/AnalyticsWeatherPage'
import { SalesBatchesPage } from '@/pages/SalesBatchesPage'
import { SalesChannelsPage } from '@/pages/SalesChannelsPage'
import { SalesOrdersPage } from '@/pages/SalesOrdersPage'
import { SalesPricesPage } from '@/pages/SalesPricesPage'
import { SalesReportsPage } from '@/pages/SalesReportsPage'
import { UsersPage } from '@/pages/UsersPage'
import { GroupsPage } from '@/pages/GroupsPage'
import { PermissionsPage } from '@/pages/PermissionsPage'
import { MapTilesPage } from '@/pages/MapTilesPage'

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
        </Route>

        <Route
          element={
            <RequireAuth>
              <AppLayout />
            </RequireAuth>
          }
        >
          <Route index element={<OverviewPage />} />
          <Route path="plots" element={<PlotsPage />} />
          <Route path="plots/:id" element={<PlotDetailPage />} />
          <Route path="trees" element={<TreesPage />} />
          <Route path="seasons" element={<SeasonsPage />} />
          <Route path="farm-works" element={<FarmWorksPage />} />
          <Route path="media" element={<MediaPage />} />
          <Route path="dictionary" element={<DictionaryPage />} />

          <Route path="analytics/dashboard" element={<AnalyticsDashboardPage />} />
          <Route path="analytics/risks" element={<AnalyticsRisksPage />} />
          <Route path="analytics/calendar" element={<AnalyticsCalendarPage />} />
          <Route path="analytics/advice" element={<AnalyticsAdvicePage />} />
          <Route path="analytics/weather" element={<AnalyticsWeatherPage />} />

          <Route path="sales/batches" element={<SalesBatchesPage />} />
          <Route path="sales/channels" element={<SalesChannelsPage />} />
          <Route path="sales/orders" element={<SalesOrdersPage />} />
          <Route path="sales/prices" element={<SalesPricesPage />} />
          <Route path="sales/reports" element={<SalesReportsPage />} />

          <Route path="system/import-export" element={<ImportExportPage />} />
          <Route path="system/map-tiles" element={<MapTilesPage />} />
          <Route path="system/users" element={<UsersPage />} />
          <Route path="system/groups" element={<GroupsPage />} />
          <Route path="system/permissions" element={<PermissionsPage />} />
          <Route path="system/settings" element={<SettingsPage />} />

          <Route path="import-export" element={<Navigate to="/system/import-export" replace />} />
          <Route path="settings" element={<Navigate to="/system/settings" replace />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
