import { Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./auth";
import Shell from "./components/Shell";
import TenantShell from "./components/TenantShell";
import { PlatformProvider, usePlatform } from "./platform";
import AuditLogs from "./pages/Audit";
import Billing from "./pages/Billing";
import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import Notifications from "./pages/Notifications";
import Plans from "./pages/Plans";
import Reports from "./pages/Reports";
import Settings from "./pages/Settings";
import Support from "./pages/Support";
import Tenants from "./pages/Tenants";
import Users from "./pages/Users";
import TenantBilling from "./pages/tenant/Billing";
import TenantBillingReports from "./pages/tenant/BillingReports";
import TenantContracts from "./pages/tenant/Contracts";
import TenantBoq from "./pages/tenant/Boq";
import { TenantPurchaseQuotes, TenantSalesQuotes } from "./pages/tenant/Quotes";
import TenantPayments from "./pages/tenant/Payments";
import TenantDashboard from "./pages/tenant/Dashboard";
import TenantExpenses from "./pages/tenant/Expenses";
import TenantDocuments from "./pages/tenant/Documents";
import TenantLabour from "./pages/tenant/Labour";
import TenantTeam from "./pages/tenant/Team";
import TenantVendors from "./pages/tenant/Vendors";
import TenantPlanning from "./pages/tenant/Planning";
import TenantParties from "./pages/tenant/Parties";
import TenantProjects from "./pages/tenant/Projects";
import TenantProjectDetail from "./pages/tenant/ProjectDetail";
import RecordDetail from "./pages/tenant/RecordDetail";
import TenantReports from "./pages/tenant/Reports";
import TenantSection from "./pages/tenant/Section";
import TenantAccount from "./pages/tenant/Account";
import TenantHelp from "./pages/tenant/Help";
import TenantReleases from "./pages/tenant/Releases";
import TenantSettings from "./pages/tenant/Settings";
import TenantTasks from "./pages/tenant/Tasks";

function RequireAuth() {
  const { user, ready } = useAuth();
  const { ready: hubReady } = usePlatform();
  const location = useLocation();
  if (!ready || !hubReady) return <div className="boot">Loading Project Hub…</div>;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  return <Outlet />;
}

function AdminFrame() {
  return (
    <Shell>
      <Outlet />
    </Shell>
  );
}

function TenantFrame() {
  return (
    <TenantShell>
      <Outlet />
    </TenantShell>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <PlatformProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<RequireAuth />}>
            <Route element={<AdminFrame />}>
              <Route path="/" element={<Dashboard />} />
              <Route path="/tenants" element={<Tenants />} />
              <Route path="/plans" element={<Plans />} />
              <Route path="/users" element={<Users />} />
              <Route path="/billing" element={<Billing />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/notifications" element={<Notifications />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/audit" element={<AuditLogs />} />
              <Route path="/support" element={<Support />} />
            </Route>
            <Route element={<TenantFrame />}>
              <Route path="/workspace" element={<TenantDashboard />} />
              <Route path="/workspace/parties" element={<TenantParties />} />
              <Route path="/workspace/projects" element={<TenantProjects />} />
              <Route path="/workspace/projects/:id" element={<TenantProjectDetail />} />
              <Route path="/workspace/planning" element={<TenantPlanning />} />
              <Route path="/workspace/planning/:id" element={<RecordDetail />} />
              <Route path="/workspace/tasks" element={<TenantTasks />} />
              <Route path="/workspace/tasks/:id" element={<RecordDetail />} />
              <Route path="/workspace/milestones" element={<TenantSection />} />
              <Route path="/workspace/gantt" element={<Navigate to="/workspace/planning?tab=gantt" replace />} />
              <Route path="/workspace/boq" element={<TenantBoq />} />
              <Route path="/workspace/boq/:id" element={<RecordDetail />} />
              <Route path="/workspace/purchase-quotes" element={<TenantPurchaseQuotes />} />
              <Route path="/workspace/purchase-quotes/:id" element={<RecordDetail />} />
              <Route path="/workspace/sales-quotes" element={<TenantSalesQuotes />} />
              <Route path="/workspace/sales-quotes/:id" element={<RecordDetail />} />
              <Route path="/workspace/billing" element={<TenantBilling />} />
              <Route path="/workspace/billing/:id" element={<RecordDetail />} />
              <Route path="/workspace/contracts" element={<TenantContracts />} />
              <Route path="/workspace/contracts/:id" element={<RecordDetail />} />
              <Route path="/workspace/billing-reports" element={<TenantBillingReports />} />
              <Route path="/workspace/payments" element={<TenantPayments />} />
              <Route path="/workspace/payments/:id" element={<RecordDetail />} />
              <Route path="/workspace/expenses" element={<TenantExpenses />} />
              <Route path="/workspace/expenses/:id" element={<RecordDetail />} />
              <Route path="/workspace/labour" element={<TenantLabour />} />
              <Route path="/workspace/labour/:id" element={<RecordDetail />} />
              <Route path="/workspace/vendors" element={<TenantVendors />} />
              <Route path="/workspace/vendors/:id" element={<RecordDetail />} />
              <Route path="/workspace/team" element={<TenantTeam />} />
              <Route path="/workspace/team/:id" element={<RecordDetail />} />
              <Route path="/workspace/documents" element={<TenantDocuments />} />
              <Route path="/workspace/documents/:id" element={<RecordDetail />} />
              <Route path="/workspace/reports" element={<TenantReports />} />
              <Route path="/workspace/settings" element={<TenantSettings />} />
              <Route path="/workspace/settings/account" element={<TenantAccount />} />
              <Route path="/workspace/help" element={<TenantHelp />} />
              <Route path="/workspace/releases" element={<TenantReleases />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </PlatformProvider>
    </AuthProvider>
  );
}
