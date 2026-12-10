import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { api as request } from "./api";
import { useAuth } from "./auth";
import { DEFAULT_MATRIX } from "./data/access";
import { PLAN_PRICE, createInitialPlatform, todayISO } from "./data/platform";
import { shortBoqName } from "./data/boqName";
const PlatformContext = createContext(null);
const DEMO_TEXT = /elsatech|abc pvt ltd|xyz corp|xyz legacy|abc traders|abc constructions|abc suppliers|elite steel|warehouse construction|new branch setup|renovation project|greenfield|skyline|ramesh kumar|suresh patel|imran khan|buildtech solutions|modern steel|electro equipments|shree cement|buildright|prime estates|urbanspace|urban space|nextgen build|royal infra|metrobuild|rahul\.sharma@abc|tejas techofy|tejastechofy|tejas patil|horizon residences|horizon tower|techofy campus|nashik aggregates|kiran joshi|meera shah|rohit kale|ananya deshmukh|ganesh pawar|pawar labour|lifthire pune|arjun naik|inv-tt-|prj-tt0/i;

function isDemoRecord(item) {
  if (!item || typeof item !== "object") return false;
  const id = String(item.id || "");
  const owner = String(item.ownerId || item.tenantId || item.projectId || "");
  if (id === "t1" || id === "prj-001" || /tejas/i.test(id) || /tejas/i.test(owner)) return true;
  const email = String(item.email || item.adminEmail || "");
  if (/@atspmp\.com$/i.test(email) && !/^admin@atspmp\.com$/i.test(email)) return true;
  if (/tejastechofy\.com/i.test(email)) return true;
  const blob = [item.name, item.domain, item.client, item.project, item.tenant, item.title, item.vendor, item.party, item.contractor, item.adminName, item.company, item.detail, item.code, item.receipt].filter(Boolean).join(" ");
  return DEMO_TEXT.test(blob);
}

function sameData(left, right) {
  try {
    return JSON.stringify(left) === JSON.stringify(right);
  } catch {
    return left === right;
  }
}

function stripDemo(state) {
  const next = { ...state };
  for (const [key, value] of Object.entries(state)) {
    if (key === "plans" || !Array.isArray(value)) continue;
    const kept = value.filter((item) => !isDemoRecord(item));
    if (kept.length !== value.length) next[key] = kept;
  }
  const tenantIds = new Set((next.tenants || []).map((item) => item.id));
  const droppedTenants = new Set((state.tenants || []).filter((item) => !tenantIds.has(item.id)).map((item) => item.id));
  if (droppedTenants.size) {
    for (const [key, value] of Object.entries(next)) {
      if (key === "plans" || key === "tenants" || !Array.isArray(value)) continue;
      const kept = value.filter((item) => {
        if (!item || typeof item !== "object") return true;
        const owner = item.ownerId || item.tenantId;
        return !owner || !droppedTenants.has(owner);
      });
      if (kept.length !== value.length) next[key] = kept;
    }
  }
  if (next.workspaceTenantId === "t1" || next.workspaceTenantId === "t-tejas" || (next.workspaceTenantId && !tenantIds.has(next.workspaceTenantId))) next.workspaceTenantId = next.tenants[0]?.id || null;
  if (next.viewingTenantId === "t1" || next.viewingTenantId === "t-tejas" || (next.viewingTenantId && !tenantIds.has(next.viewingTenantId))) next.viewingTenantId = null;
  if (next.access?.roleByEmail) {
    const roleByEmail = { ...next.access.roleByEmail };
    let changed = false;
    for (const email of Object.keys(roleByEmail)) {
      if (/tejastechofy|@atspmp\.com$/i.test(email) && !/^admin@atspmp\.com$/i.test(email)) {
        delete roleByEmail[email];
        changed = true;
      }
    }
    if (changed) next.access = { ...next.access, roleByEmail };
  }
  if (!(next.people || []).length && !(next.directoryUsers || []).length) {
    next.directory = { tenantUsers: 0, admins: 0, others: 0 };
  }
  return next;
}

function brandName(value, fallback = "Project Hub") {
  const next = String(value || "").replace(/\bATS\b/gi, "").replace(/\s+/g, " ").trim();
  return next || fallback;
}

function hydrate(remote) {
  const fresh = createInitialPlatform();
  if (!remote) return fresh;
  const settings = { ...fresh.settings, ...(remote.settings || {}), features: { ...fresh.settings.features, ...(remote.settings?.features || {}) }, branding: { ...fresh.settings.branding, ...(remote.settings?.branding || {}) }, email: { ...fresh.settings.email, ...(remote.settings?.email || {}) }, security: { ...fresh.settings.security, ...(remote.settings?.security || {}) }, integrations: { ...fresh.settings.integrations, ...(remote.settings?.integrations || {}) }, limits: { ...fresh.settings.limits, ...(remote.settings?.limits || {}) } };
  settings.platformName = brandName(settings.platformName);
  settings.companyName = brandName(settings.companyName, settings.companyName);
  settings.branding = { ...settings.branding, logoText: brandName(settings.branding.logoText, "Hub") };
  settings.email = { ...settings.email, fromName: brandName(settings.email.fromName) };
  return {
    ...fresh,
    ...remote,
    settings,
    orgProfile: { ...fresh.orgProfile, ...(remote.orgProfile || {}), toggles: { ...fresh.orgProfile.toggles, ...(remote.orgProfile?.toggles || {}) }, integrations: { ...fresh.orgProfile.integrations, ...(remote.orgProfile?.integrations || {}) } },
    account: { ...fresh.account, ...(remote.account || {}), notifications: { ...fresh.account.notifications, ...(remote.account?.notifications || {}) }, links: { ...fresh.account.links, ...(remote.account?.links || {}) }, sessions: remote.account?.sessions?.length ? remote.account.sessions : fresh.account.sessions, activity: remote.account?.activity?.length ? remote.account.activity : fresh.account.activity },
    access: {
      roleByEmail: { ...(remote.access?.roleByEmail || {}) },
      matrix: Object.fromEntries(Object.keys(DEFAULT_MATRIX).map((role) => [role, { ...DEFAULT_MATRIX[role], ...(remote.access?.matrix?.[role] || {}) }])),
    },
  };
}

function shapeBoqItem(draft) {
  const qty = Number(draft.qty) || 0;
  const procured = Number(draft.procured) || 0;
  const rate = Number(draft.rate) || 0;
  const full = String(draft.spec || draft.name || "").replace(/\s+/g, " ").trim();
  const typed = String(draft.name || "").trim();
  const name = typed.length > 70 || (full.length > 70 && typed === full) ? shortBoqName(full || typed) : typed;
  return {
    id: draft.id || `boq-${Date.now()}`,
    ownerId: draft.ownerId || "",
    projectId: draft.projectId,
    project: draft.project,
    code: String(draft.code || "").trim() || `NEW-${Date.now().toString().slice(-4)}`,
    name,
    category: draft.category || "Civil Work",
    unit: draft.unit || "Nos",
    qty,
    procured,
    pending: Math.max(qty - procured, 0),
    rate,
    cost: Number(draft.cost) || qty * rate,
    status: draft.status || "Pending",
    vendor: draft.vendor || "",
    active: true,
    spec: full || `${name} supplied for ${draft.category || "BOQ"}.`,
    orders: [],
    deliveries: [],
    quotes: [],
    added: true,
  };
}

export function PlatformProvider({ children }) {
  const { user, ready: authReady } = useAuth();
  const actor = `${user?.first_name || ""} ${user?.last_name || ""}`.trim() || user?.email || "Admin";
  const [state, setState] = useState(createInitialPlatform);
  const [ready, setReady] = useState(false);
  const serverRef = useRef(null);
  const pendingRef = useRef(null);
  const timerRef = useRef(null);
  const chainRef = useRef(Promise.resolve());
  const genRef = useRef(0);

  useEffect(() => {
    if (!authReady) return undefined;
    if (!user) {
      setReady(true);
      return undefined;
    }
    let active = true;
    setReady(false);
    (async () => {
      try {
        let remote = await request("/api/hub/state/");
        if (!remote?.seeded && user.role === "admin") {
          await request("/api/hub/state/", { method: "PUT", body: createInitialPlatform() });
          remote = await request("/api/hub/state/");
        }
        const merged = hydrate(remote?.state);
        const next = stripDemo(merged);
        if (!active) return;
        const loadGen = genRef.current;
        const patch = {};
        for (const key of Object.keys(next)) {
          if (Array.isArray(merged[key]) && Array.isArray(next[key]) && merged[key].length !== next[key].length && !sameData(merged[key], next[key])) {
            patch[key] = next[key];
          }
        }
        if (!sameData(merged.directory, next.directory)) patch.directory = next.directory;
        if (next.settings?.platformName !== merged.settings?.platformName) patch.settings = next.settings;
        if (next.workspaceTenantId !== merged.workspaceTenantId) patch.workspaceTenantId = next.workspaceTenantId;
        if (next.viewingTenantId !== merged.viewingTenantId) patch.viewingTenantId = next.viewingTenantId;
        if (!sameData(merged.access, next.access)) patch.access = next.access;
        if (Object.keys(patch).length) {
          try { await request("/api/hub/state/", { method: "PATCH", body: patch }); } catch { /* keep local data even if cleanup does not save */ }
        }
        if (!active) return;
        if (genRef.current !== loadGen) {
          if (!serverRef.current) serverRef.current = next;
          return;
        }
        serverRef.current = pendingRef.current || next;
        setState(pendingRef.current || next);
      } catch {
        if (!active) return;
        const fallback = createInitialPlatform();
        serverRef.current = null;
        setState(fallback);
      } finally {
        if (active) setReady(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [authReady, user]);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  function persist(snapshot) {
    if (!snapshot) return Promise.resolve();
    const previous = serverRef.current || {};
    const patch = {};
    const keys = new Set([...Object.keys(previous), ...Object.keys(snapshot)]);
    for (const key of keys) {
      if (!sameData(snapshot[key], previous[key])) patch[key] = snapshot[key];
    }
    if (!Object.keys(patch).length) return Promise.resolve();
    return request("/api/hub/state/", { method: "PATCH", body: patch })
      .then(() => {
        if (pendingRef.current && pendingRef.current !== snapshot) return persist(pendingRef.current);
        serverRef.current = snapshot;
        pendingRef.current = null;
      })
      .catch(() => {
        // Keep the screen as the person left it; the next edit retries the save.
      });
  }

  function commit(recipe) {
    setState((current) => {
      const next = recipe(current);
      pendingRef.current = next;
      genRef.current += 1;
      const immediate = serverRef.current && next.access !== serverRef.current.access;
      clearTimeout(timerRef.current);
      const run = () => {
        const snapshot = pendingRef.current;
        chainRef.current = chainRef.current.then(() => persist(snapshot)).catch(() => {});
      };
      if (immediate) run();
      else timerRef.current = setTimeout(run, 250);
      return next;
    });
  }

  const api = useMemo(() => {
    function stamp(title, detail, tone = "blue") {
      return { id: `a-${Date.now()}`, title, detail, time: "Just now", tone };
    }

    return {
      state,
      addTenant(draft) {
        const name = draft.name.trim();
        const monthlyFee = draft.status === "active" ? (PLAN_PRICE[draft.plan] || 0) : 0;
        const domain = (draft.domain || "").trim().toLowerCase() || `${name.toLowerCase().replace(/[^a-z0-9]+/g, "")}.com`;
        const tenant = {
          id: `t-${Date.now()}`,
          name,
          plan: draft.plan,
          status: draft.status,
          registered: new Date().toISOString().slice(0, 10),
          adminEmail: draft.adminEmail.trim().toLowerCase(),
          adminName: draft.adminName.trim() || "Tenant Admin",
          domain,
          industry: draft.industry || "Construction & Real Estate",
          region: draft.region || "India",
          timezone: "Asia/Kolkata",
          users: 1,
          projects: 0,
          revenueYtd: 0,
          billingCycle: "monthly",
          nextBilling: draft.status === "trial" ? null : new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
          amount: monthlyFee,
          monthlyFee,
          autoRenew: true,
          storageGb: 0,
          storageLimitGb: 100,
          usageStorageGb: 0,
          apiCalls: 0,
          apiLimit: 100000,
          projectList: [],
          createdBy: `${actor} (Super Admin)`,
          showcaseOrder: null,
        };
        commit((current) => ({
          ...current,
          tenants: [tenant, ...current.tenants],
          directory: {
            ...current.directory,
            tenantUsers: current.directory.tenantUsers + 1,
            admins: current.directory.admins + 1,
          },
          people: [
            {
              id: `p-${Date.now()}`,
              name: draft.adminName.trim() || "Tenant Admin",
              email: tenant.adminEmail,
              role: "Tenant Admin",
              tenant: tenant.name,
              status: "active",
            },
            ...current.people,
          ],
          activities: [stamp("New tenant registered", tenant.name), ...current.activities],
          notifications: [
            { id: `n-${Date.now()}`, title: "New tenant registered", detail: `${tenant.name} joined on the ${draft.plan} plan.`, time: "Just now", unread: true },
            ...current.notifications,
          ],
          audit: [
            { id: `l-${Date.now()}`, actor: actor, action: "Registered tenant", target: tenant.name, time: "Just now" },
            ...current.audit,
          ],
        }));
      },
      setTenantStatus(id, status) {
        commit((current) => {
          const tenant = current.tenants.find((item) => item.id === id);
          if (!tenant) return current;
          const title = status === "suspended" ? "Tenant suspended" : status === "active" ? "Tenant reactivated" : "Tenant updated";
          const subscriptionStatus = status === "suspended" ? "past_due" : status === "expired" ? "cancelled" : status === "trial" ? "trial" : "active";
          return {
            ...current,
            tenants: current.tenants.map((item) => (item.id === id ? { ...item, status, subscriptionStatus, monthlyFee: status === "active" ? (item.monthlyFee || PLAN_PRICE[item.plan] || 0) : 0 } : item)),
            activities: [stamp(title, tenant.name, status === "suspended" ? "red" : "green"), ...current.activities],
            audit: [
              { id: `l-${Date.now()}`, actor: actor, action: title, target: tenant.name, time: "Just now" },
              ...current.audit,
            ],
          };
        });
      },
      setTenantPlan(id, plan) {
        commit((current) => {
          const tenant = current.tenants.find((item) => item.id === id);
          if (!tenant) return current;
          const monthlyFee = tenant.status === "active" ? (PLAN_PRICE[plan] || 0) : 0;
          return {
            ...current,
            tenants: current.tenants.map((item) => (item.id === id ? { ...item, plan, monthlyFee, amount: item.billingCycle === "yearly" ? monthlyFee * 12 : monthlyFee } : item)),
            activities: [stamp("Subscription changed", `${tenant.name} → ${plan}`, "green"), ...current.activities],
            audit: [
              { id: `l-${Date.now()}`, actor: actor, action: "Changed plan", target: `${tenant.name} → ${plan}`, time: "Just now" },
              ...current.audit,
            ],
          };
        });
      },
      updateTenant(id, patch) {
        commit((current) => {
          const tenant = current.tenants.find((item) => item.id === id);
          if (!tenant) return current;
          return {
            ...current,
            tenants: current.tenants.map((item) => (item.id === id ? { ...item, ...patch } : item)),
            audit: [
              { id: `l-${Date.now()}`, actor: actor, action: "Updated tenant", target: tenant.name, time: "Just now" },
              ...current.audit,
            ],
          };
        });
      },
      deleteTenant(id) {
        commit((current) => {
          const tenant = current.tenants.find((item) => item.id === id);
          if (!tenant) return current;
          return {
            ...current,
            tenants: current.tenants.filter((item) => item.id !== id),
            viewingTenantId: current.viewingTenantId === id ? null : current.viewingTenantId,
            activities: [stamp("Tenant deleted", tenant.name, "red"), ...current.activities],
            audit: [
              { id: `l-${Date.now()}`, actor: actor, action: "Deleted tenant", target: tenant.name, time: "Just now" },
              ...current.audit,
            ],
          };
        });
      },
      updateSubscription(id, patch) {
        commit((current) => {
          const tenant = current.tenants.find((item) => item.id === id);
          if (!tenant) return current;
          const next = { ...tenant, ...patch };
          if (patch.plan && patch.amount == null) {
            const fee = PLAN_PRICE[patch.plan] || 0;
            next.monthlyFee = next.status === "active" ? fee : 0;
            next.amount = next.billingCycle === "yearly" ? fee * 12 : fee;
          }
          if (patch.status) {
            next.subscriptionStatus = patch.status === "suspended" ? "past_due" : patch.status === "expired" ? "cancelled" : patch.status === "trial" ? "trial" : "active";
            next.monthlyFee = patch.status === "active" ? (next.monthlyFee || PLAN_PRICE[next.plan] || 0) : 0;
          }
          return {
            ...current,
            tenants: current.tenants.map((item) => (item.id === id ? next : item)),
            activities: [stamp("Subscription updated", tenant.name, "green"), ...current.activities],
            audit: [
              { id: `l-${Date.now()}`, actor: actor, action: "Updated subscription", target: tenant.name, time: "Just now" },
              ...current.audit,
            ],
          };
        });
      },
      addPlan(draft) {
        const id = draft.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-");
        commit((current) => ({
          ...current,
          plans: [...current.plans, { id, name: draft.name.trim(), price: Number(draft.price) || 0, cycle: draft.cycle, active: true, description: draft.description.trim() }],
          audit: [
            { id: `l-${Date.now()}`, actor: actor, action: "Created plan", target: draft.name.trim(), time: "Just now" },
            ...current.audit,
          ],
        }));
      },
      updatePlan(id, patch) {
        commit((current) => ({
          ...current,
          plans: current.plans.map((plan) => (plan.id === id ? { ...plan, ...patch } : plan)),
          audit: [
            { id: `l-${Date.now()}`, actor: actor, action: "Updated plan", target: id, time: "Just now" },
            ...current.audit,
          ],
        }));
      },
      setViewingTenant(id) {
        commit((current) => ({ ...current, viewingTenantId: id, workspaceTenantId: id || current.workspaceTenantId }));
      },
      setWorkspaceTenant(id) {
        commit((current) => (current.workspaceTenantId === id ? current : { ...current, workspaceTenantId: id }));
      },
      addParty(draft) {
        const item = {
          id: `pty-${Date.now()}`,
          ownerId: draft.ownerId,
          name: draft.name.trim(),
          type: draft.type || "Client",
          contact: (draft.contact || "").trim(),
          email: (draft.email || "").trim(),
          phone: (draft.phone || "").trim(),
          gst: (draft.gst || "").trim(),
          city: (draft.city || "").trim(),
          address: (draft.address || "").trim(),
          notes: (draft.notes || "").trim(),
          created: new Date().toISOString().slice(0, 10),
        };
        commit((current) => ({
          ...current,
          parties: [item, ...(current.parties || [])],
          audit: [{ id: `l-${Date.now()}`, actor: actor, action: "Created party", target: item.name, time: "Just now" }, ...current.audit],
        }));
        return item;
      },
      updateParty(id, patch) {
        commit((current) => {
          const parties = (current.parties || []).map((item) => (item.id === id ? { ...item, ...patch } : item));
          const party = parties.find((item) => item.id === id);
          return {
            ...current,
            parties,
            workProjects: party
              ? (current.workProjects || []).map((item) => (item.partyId === id ? { ...item, client: party.name } : item))
              : current.workProjects,
          };
        });
      },
      deleteParty(id) {
        commit((current) => ({
          ...current,
          parties: (current.parties || []).filter((item) => item.id !== id),
          audit: [{ id: `l-${Date.now()}`, actor: actor, action: "Deleted party", target: id, time: "Just now" }, ...current.audit],
        }));
      },
      addWorkProject(draft) {
        const ownerId = draft.ownerId;
        const seq = Date.now().toString().slice(-4);
        const item = {
          id: `prj-${Date.now()}`,
          code: `PRJ-${seq}`,
          name: draft.name.trim(),
          partyId: draft.partyId || "",
          client: (draft.client || "").trim(),
          location: (draft.location || "").trim() || "Mumbai",
          start: draft.start || new Date().toISOString().slice(0, 10),
          end: draft.end || new Date(Date.now() + 180 * 86400000).toISOString().slice(0, 10),
          status: draft.status || "Planning",
          progress: Number(draft.progress) || 0,
          value: Number(draft.value) || 0,
          manager: (draft.manager || "").trim(),
          type: draft.type || "Commercial",
          description: (draft.description || "").trim() || `${draft.name.trim()} for ${(draft.client || "").trim()}.`,
          ownerId,
          added: true,
          tasks: ["Kickoff"],
          team: (draft.manager || "").trim() ? [(draft.manager || "").trim()] : [],
          docs: [],
          milestones: [{ name: "Kickoff", when: "This month", state: "current" }],
        };
        commit((current) => ({
          ...current,
          workProjects: [item, ...(current.workProjects || [])],
          audit: [{ id: `l-${Date.now()}`, actor: actor, action: "Created project", target: item.name, time: "Just now" }, ...current.audit],
        }));
      },
      updateWorkProject(id, patch) {
        commit((current) => ({
          ...current,
          workProjects: (current.workProjects || []).map((item) => (item.id === id ? { ...item, ...patch } : item)),
        }));
      },
      addPlanTask(draft) {
        const item = {
          id: `task-${Date.now()}`,
          projectId: draft.projectId,
          code: draft.code || "6",
          name: draft.name.trim(),
          start: draft.start,
          end: draft.end,
          status: draft.status,
          parent: draft.parent || "",
          type: draft.type || "Site",
          added: true,
        };
        commit((current) => ({
          ...current,
          planTasks: [...(current.planTasks || []), item],
          audit: [{ id: `l-${Date.now()}`, actor: actor, action: "Added task", target: item.name, time: "Just now" }, ...current.audit],
        }));
      },
      addWorkTask(draft) {
        const item = {
          id: `wt-${Date.now()}`,
          projectId: draft.projectId,
          project: draft.project,
          code: draft.code,
          name: draft.name.trim(),
          milestone: draft.milestone,
          assignee: draft.assignee,
          createdBy: actor,
          priority: draft.priority,
          start: draft.start,
          end: draft.end,
          status: draft.status,
          progress: draft.status === "Completed" ? 100 : 0,
          estimated: Number(draft.estimated) || 8,
          actual: 0,
          tags: [draft.name.trim()],
          summary: draft.summary.trim() || draft.name.trim(),
          description: draft.summary.trim() || draft.name.trim(),
          subtasks: [],
          comments: [],
          files: [],
          history: [{ title: "Task created", when: "Just now" }],
          added: true,
        };
        commit((current) => ({
          ...current,
          workTasks: [item, ...(current.workTasks || [])],
          audit: [{ id: `l-${Date.now()}`, actor: actor, action: "Added task", target: item.name, time: "Just now" }, ...current.audit],
        }));
      },
      addBoqItem(draft) {
        const item = shapeBoqItem(draft);
        commit((current) => ({
          ...current,
          boqItems: [item, ...(current.boqItems || [])],
          audit: [{ id: `l-${Date.now()}`, actor: actor, action: "Added BOQ item", target: item.name, time: "Just now" }, ...current.audit],
        }));
      },
      addBoqItems(drafts) {
        const items = (drafts || []).map((draft, index) => shapeBoqItem({ ...draft, id: draft.id || `boq-${Date.now()}-${index}` }));
        if (!items.length) return;
        commit((current) => ({
          ...current,
          boqItems: [...items, ...(current.boqItems || [])],
          audit: [{ id: `l-${Date.now()}`, actor: actor, action: `Imported ${items.length} BOQ items`, target: items[0].project || "BOQ", time: "Just now" }, ...current.audit],
        }));
      },
      updateBoqItem(id, patch) {
        commit((current) => ({
          ...current,
          boqItems: (current.boqItems || []).map((item) => (item.id === id ? { ...item, ...patch } : item)),
        }));
      },
      setBoqStatus(ids, status) {
        const chosen = new Set(ids);
        commit((current) => ({
          ...current,
          boqItems: (current.boqItems || []).map((item) => (chosen.has(item.id) ? { ...item, status } : item)),
        }));
      },
      addQuote(kind, draft) {
        const sales = kind === "sales";
        const key = sales ? "salesQuotes" : "purchaseQuotes";
        const prefix = sales ? "SQ" : "PQ";
        const item = {
          id: draft.id || `${sales ? "sq" : "pq"}-${Date.now()}`,
          ownerId: draft.ownerId || "",
          kind: sales ? "sales" : "purchase",
          code: String(draft.code || "").trim() || `${prefix}-${Date.now().toString().slice(-4)}`,
          name: String(draft.name || "").trim(),
          party: String(draft.party || "").trim(),
          project: draft.project || "",
          projectId: draft.projectId || "",
          date: draft.date || todayISO(),
          validUntil: draft.validUntil || "",
          amount: Number(draft.amount) || 0,
          status: draft.status || "Draft",
          notes: String(draft.notes || "").trim(),
        };
        commit((current) => ({
          ...current,
          [key]: [item, ...(current[key] || [])],
          audit: [{ id: `l-${Date.now()}`, actor: actor, action: `Added ${sales ? "sales" : "purchase"} quote`, target: item.code, time: "Just now" }, ...current.audit],
        }));
      },
      updateQuote(kind, id, patch) {
        const key = kind === "sales" ? "salesQuotes" : "purchaseQuotes";
        commit((current) => ({
          ...current,
          [key]: (current[key] || []).map((item) => (item.id === id ? { ...item, ...patch } : item)),
        }));
      },
      addClientInvoice(draft) {
        const amount = Number(draft.amount) || 0;
        const item = {
          id: draft.id || `inv-${Date.now()}`,
          code: draft.code || `INV-${Date.now().toString().slice(-4)}`,
          client: draft.client,
          project: draft.project,
          projectTitle: draft.project,
          projectCode: "PRJ-001",
          issued: draft.issued,
          due: draft.due,
          amount,
          received: 0,
          balance: amount,
          status: "Pending",
          terms: "30 Days",
          gstRate: 18,
          gst: Math.round(amount * 18 / 118),
          createdBy: actor,
          description: draft.description?.trim() || `Invoice for ${draft.project}.`,
          payments: [],
          attachments: [],
          notes: [],
          added: true,
        };
        commit((current) => ({
          ...current,
          clientInvoices: [item, ...(current.clientInvoices || [])],
          audit: [{ id: `l-${Date.now()}`, actor: actor, action: "Created invoice", target: item.code, time: "Just now" }, ...current.audit],
        }));
      },
      updateClientInvoice(id, patch) {
        commit((current) => ({
          ...current,
          clientInvoices: (current.clientInvoices || []).map((item) => (item.id === id ? { ...item, ...patch, balance: (patch.amount ?? item.amount) - (patch.received ?? item.received) } : item)),
        }));
      },
      addClientPayment(draft) {
        const amount = Number(draft.amount) || 0;
        const item = {
          id: draft.id || `pay-${Date.now()}`,
          receipt: draft.receipt || `RCP-${Date.now().toString().slice(-4)}`,
          date: draft.date,
          client: draft.client,
          project: draft.project,
          projectTitle: `${draft.project} (PRJ-001)`,
          projectCode: "PRJ-001",
          invoice: draft.invoice,
          amount,
          mode: draft.mode,
          reference: draft.reference.trim(),
          status: draft.status || "Allocated",
          bank: "HDFC Bank",
          account: `${draft.client} - XXXX1234`,
          createdBy: actor,
          notes: draft.notes?.trim() || "Payment recorded from the workspace.",
          files: [],
          invoiceAmount: amount,
          allocated: draft.status === "Allocated" ? amount : 0,
          balance: draft.status === "Allocated" ? 0 : amount,
          added: true,
        };
        commit((current) => ({
          ...current,
          clientPayments: [item, ...(current.clientPayments || [])],
          audit: [{ id: `l-${Date.now()}`, actor: actor, action: "Recorded payment", target: item.receipt, time: "Just now" }, ...current.audit],
        }));
      },
      addClientContract(draft) {
        const item = {
          id: draft.id || `ct-${Date.now()}`,
          code: draft.code || `CT-${Date.now().toString().slice(-4)}`,
          name: draft.name.trim(),
          client: draft.client,
          project: draft.project,
          projectCode: "PRJ-001",
          type: draft.type,
          start: draft.start,
          end: draft.end,
          value: Number(draft.value) || 0,
          status: draft.status || "Active",
          terms: "30% Advance, 40% Milestone, 30% Completion",
          scope: draft.scope?.trim() || `Scope of work for ${draft.project}.`,
          createdBy: actor,
          createdOn: draft.start,
          documents: ["contract.pdf"],
          history: [{ title: "Contract created", when: "Just now" }],
          added: true,
        };
        commit((current) => ({
          ...current,
          clientContracts: [item, ...(current.clientContracts || [])],
          audit: [{ id: `l-${Date.now()}`, actor: actor, action: "Added contract", target: item.name, time: "Just now" }, ...current.audit],
        }));
      },
      addWorkExpense(draft) {
        const amount = Number(draft.amount) || 0;
        const tax = Math.round(amount * 0.18);
        const item = {
          id: draft.id || `exp-${Date.now()}`,
          code: draft.code || `EXP-${Date.now().toString().slice(-4)}`,
          date: draft.date,
          description: draft.description.trim(),
          detail: draft.detail?.trim() || draft.description.trim(),
          project: draft.project,
          projectCode: "PRJ-001",
          category: draft.category,
          party: draft.party.trim(),
          kind: draft.kind || "Vendor",
          amount,
          tax,
          total: amount + tax,
          status: draft.status || "Pending",
          paymentStatus: draft.status === "Approved" ? "Paid" : "Unpaid",
          paymentDate: draft.date,
          paidThrough: "Bank Transfer (HDFC - 1234)",
          createdBy: actor,
          createdOn: "Just now",
          invoiceNo: draft.invoiceNo || `INV-${Date.now().toString().slice(-4)}`,
          invoiceDate: draft.date,
          attachments: [],
          approvals: [{ title: "Submitted", when: "Just now", by: actor }],
          notes: [],
          added: true,
        };
        commit((current) => ({
          ...current,
          workExpenses: [item, ...(current.workExpenses || [])],
          audit: [{ id: `l-${Date.now()}`, actor: actor, action: "Added expense", target: item.description, time: "Just now" }, ...current.audit],
        }));
      },
      addLabourWorker(draft) {
        const days = Number(draft.days) || 0;
        const rate = Number(draft.rate) || 0;
        const item = {
          id: draft.id || `wk-${Date.now()}`,
          code: draft.code || `WK-${Date.now().toString().slice(-4)}`,
          name: draft.name.trim(),
          contractor: draft.contractor.trim(),
          project: draft.project,
          projectCode: "PRJ-001",
          type: draft.type,
          days,
          rate,
          amount: days * rate,
          status: draft.status || "Pending",
          phone: draft.phone || "+91 98765 43210",
          joined: draft.joined || new Date().toISOString().slice(0, 10),
          bank: "HDFC - 1234567890",
          aadhaar: "XXXX-XXXX-1234",
          lastPaid: new Date().toISOString().slice(0, 10),
          nextPaid: "2025-11-28",
          active: "Active",
          payments: [],
          advances: [],
          deductions: [],
          added: true,
        };
        commit((current) => ({
          ...current,
          labourWorkers: [item, ...(current.labourWorkers || [])],
          audit: [{ id: `l-${Date.now()}`, actor: actor, action: "Added worker", target: item.name, time: "Just now" }, ...current.audit],
        }));
      },
      updateLabourWorker(id, patch) {
        commit((current) => ({
          ...current,
          labourWorkers: (current.labourWorkers || []).map((item) => (item.id === id ? { ...item, ...patch } : item)),
        }));
      },
      addVendor(draft) {
        const item = {
          id: draft.id || `sup-${Date.now()}`,
          code: `SUP-${Date.now().toString().slice(-4)}`,
          name: draft.name.trim(),
          type: draft.type || "Material Supplier",
          phone: draft.phone || "+91 98765 43210",
          email: draft.email || "accounts@vendor.example",
          city: draft.city || "Nashik, Maharashtra",
          gst: "27ABCDE1234F1Z5",
          pan: "ABCDE1234F",
          address: draft.address || "Nashik, Maharashtra",
          terms: "30 Days",
          credit: Number(draft.credit) || 1000000,
          outstanding: 0,
          paidYtd: 0,
          status: "Active",
          createdBy: actor,
          createdOn: new Date().toISOString().slice(0, 10),
          payments: [],
          orders: [],
          added: true,
        };
        commit((current) => ({
          ...current,
          vendorDirectory: [item, ...(current.vendorDirectory || [])],
          audit: [{ id: `l-${Date.now()}`, actor: actor, action: "Added vendor", target: item.name, time: "Just now" }, ...current.audit],
        }));
      },
      updateVendor(id, patch) {
        commit((current) => ({
          ...current,
          vendorDirectory: (current.vendorDirectory || []).map((item) => (item.id === id ? { ...item, ...patch } : item)),
        }));
      },
      addVendorInvoice(draft) {
        const amount = Number(draft.amount) || 0;
        const paid = Number(draft.paid) || 0;
        const item = {
          id: draft.id || `vin-${Date.now()}`,
          code: draft.code || `INV-${Date.now().toString().slice(-4)}`,
          vendorId: draft.vendorId,
          vendor: draft.vendor,
          project: draft.project,
          projectCode: "PRJ-001",
          po: draft.po || `PO-${Date.now().toString().slice(-4)}`,
          date: draft.date,
          due: draft.due,
          amount,
          paid,
          balance: amount - paid,
          status: draft.status || "Pending",
          added: true,
        };
        commit((current) => ({
          ...current,
          vendorInvoices: [item, ...(current.vendorInvoices || [])],
          audit: [{ id: `l-${Date.now()}`, actor: actor, action: "Added vendor invoice", target: item.code, time: "Just now" }, ...current.audit],
        }));
      },
      addTeamMember(draft) {
        const projects = draft.projects || [];
        const item = {
          id: draft.id || `emp-${Date.now()}`,
          code: draft.code || `EMP-${Date.now().toString().slice(-4)}`,
          name: draft.name.trim(),
          department: draft.department,
          role: draft.role.trim(),
          joined: draft.joined || new Date().toISOString().slice(0, 10),
          tenure: "Just joined",
          status: draft.status || "Active",
          phone: draft.phone || "+91 98765 43210",
          email: draft.email || "employee@company.com",
          city: "Nashik, Maharashtra",
          location: "Nashik Office",
          reportsTo: "Director",
          employment: "Full Time",
          salary: Number(draft.salary) || 600000,
          skills: ["Coordination"],
          projects,
          projectLabel: projects.length ? `${projects.length} Project${projects.length > 1 ? "s" : ""}` : "-",
          lastLogin: "24 Oct 2026 10:30 AM",
          performance: "New joiner",
          added: true,
        };
        commit((current) => ({
          ...current,
          teamMembers: [item, ...(current.teamMembers || [])],
          audit: [{ id: `l-${Date.now()}`, actor: actor, action: "Added employee", target: item.name, time: "Just now" }, ...current.audit],
        }));
      },
      updateTeamMember(id, patch) {
        commit((current) => ({
          ...current,
          teamMembers: (current.teamMembers || []).map((item) => (item.id === id ? { ...item, ...patch } : item)),
        }));
      },
      addProjectDocument(draft) {
        const item = {
          id: draft.id || `doc-${Date.now()}`,
          name: draft.name.trim(),
          project: draft.project,
          projectCode: "PRJ-001",
          type: draft.type || "Report",
          size: draft.size || "1.2 MB",
          sizeMb: Number(draft.sizeMb) || 1.2,
          version: "v1.0",
          by: actor,
          date: draft.date || new Date().toISOString().slice(0, 10),
          uploadedAt: "24 Oct 2026 10:30 AM",
          status: draft.status || "Pending",
          tags: draft.tags || ["General"],
          shared: Boolean(draft.shared),
          deleted: false,
          description: draft.description || draft.name.trim(),
          approvedBy: "",
          approvedAt: "",
          modified: "Just now",
          added: true,
        };
        commit((current) => ({
          ...current,
          projectDocuments: [item, ...(current.projectDocuments || [])],
          audit: [{ id: `l-${Date.now()}`, actor: actor, action: "Added document", target: item.name, time: "Just now" }, ...current.audit],
        }));
      },
      addSavedReport(draft) {
        const item = {
          id: draft.id || `sr-${Date.now()}`,
          name: draft.name.trim(),
          type: draft.type || "Project",
          date: draft.date || "2026-10-24",
          added: true,
        };
        commit((current) => ({
          ...current,
          savedReports: [item, ...(current.savedReports || [])],
          audit: [{ id: `l-${Date.now()}`, actor: actor, action: "Generated report", target: item.name, time: "Just now" }, ...current.audit],
        }));
      },
      updateProjectDocument(id, patch) {
        commit((current) => ({
          ...current,
          projectDocuments: (current.projectDocuments || []).map((item) => (item.id === id ? { ...item, ...patch } : item)),
        }));
      },
      updateVendorInvoice(id, patch) {
        commit((current) => ({
          ...current,
          vendorInvoices: (current.vendorInvoices || []).map((item) => (item.id === id ? { ...item, ...patch } : item)),
        }));
      },
      updateWorkExpense(id, patch) {
        commit((current) => ({
          ...current,
          workExpenses: (current.workExpenses || []).map((item) => (item.id === id ? { ...item, ...patch } : item)),
        }));
      },
      updateClientContract(id, patch) {
        commit((current) => ({
          ...current,
          clientContracts: (current.clientContracts || []).map((item) => (item.id === id ? { ...item, ...patch, value: patch.value != null ? Number(patch.value) : item.value } : item)),
        }));
      },
      updateClientPayment(id, patch) {
        commit((current) => ({
          ...current,
          clientPayments: (current.clientPayments || []).map((item) => (item.id === id ? { ...item, ...patch } : item)),
        }));
      },
      addPurchaseOrder(draft) {
        const item = {
          id: draft.id || `po-${Date.now()}`,
          code: draft.code || `PO-${Date.now().toString().slice(-4)}`,
          vendor: draft.vendor,
          item: draft.item.trim(),
          qty: Number(draft.qty) || 1,
          value: Number(draft.value) || 0,
          status: draft.status,
          projectId: draft.projectId,
          added: true,
        };
        commit((current) => ({
          ...current,
          purchaseOrders: [item, ...(current.purchaseOrders || [])],
          audit: [{ id: `l-${Date.now()}`, actor: actor, action: "Created purchase order", target: item.code, time: "Just now" }, ...current.audit],
        }));
      },
      updateWorkTask(id, patch) {
        commit((current) => ({
          ...current,
          workTasks: (current.workTasks || []).map((item) => (item.id === id ? { ...item, ...patch } : item)),
        }));
      },
      updatePlanTask(id, patch) {
        commit((current) => ({
          ...current,
          planTasks: (current.planTasks || []).map((item) => (item.id === id ? { ...item, ...patch } : item)),
        }));
      },
      inviteUser(draft) {
        const email = draft.email.trim().toLowerCase();
        const user = {
          id: `u-${Date.now()}`,
          name: draft.name.trim(),
          email,
          role: draft.role,
          tenant: draft.tenant,
          status: "active",
          department: draft.department || "Management",
          phone: draft.phone || "—",
          joined: new Date().toISOString().slice(0, 10),
          lastLogin: "Never",
          designation: draft.role,
          roles: [draft.role],
          activity: [{ title: "Invite sent", time: "Just now", tone: "blue" }],
        };
        commit((current) => ({
          ...current,
          directory: { ...current.directory, admins: current.directory.admins + 1 },
          directoryUsers: [user, ...(current.directoryUsers || [])],
          people: [
            { id: `p-${Date.now()}`, name: user.name, email, role: draft.role, tenant: draft.tenant, status: "active" },
            ...current.people,
          ],
          activities: [stamp("New user added", email, "purple"), ...current.activities],
          audit: [
            { id: `l-${Date.now()}`, actor: actor, action: "Invited user", target: email, time: "Just now" },
            ...current.audit,
          ],
        }));
      },
      updateDirectoryUser(id, patch) {
        commit((current) => ({
          ...current,
          directoryUsers: current.directoryUsers.map((user) => (user.id === id ? { ...user, ...patch } : user)),
        }));
      },
      decideAccessRequest(id, status) {
        commit((current) => {
          const request = current.accessRequests.find((item) => item.id === id);
          if (!request) return current;
          const accepted = status === "approved" ? [{
            id: `u-${Date.now()}`,
            name: request.name,
            email: request.email,
            role: request.role,
            tenant: request.tenant,
            status: "active",
            department: "Management",
            phone: "—",
            joined: new Date().toISOString().slice(0, 10),
            lastLogin: "Never",
            designation: request.role,
            roles: [request.role],
            activity: [{ title: "Access request approved", time: "Just now", tone: "green" }],
          }] : [];
          return {
            ...current,
            accessRequests: current.accessRequests.map((item) => (item.id === id ? { ...item, status } : item)),
            directoryUsers: [...accepted, ...current.directoryUsers],
            audit: [
              { id: `l-${Date.now()}`, actor: actor, action: status === "approved" ? "Approved access" : "Rejected access", target: request.email, time: "Just now" },
              ...current.audit,
            ],
          };
        });
      },
      addInvoice(draft) {
        const sequence = Date.now().toString().slice(-4);
        const amount = Number(draft.amount) || 0;
        const invoice = {
          id: `INV-${sequence}`,
          number: `INV-2026-${sequence}`,
          tenant: draft.tenant,
          plan: draft.plan,
          amount,
          status: "pending",
          issued: draft.issued,
          due: draft.due,
          paidOn: null,
          method: "",
          utr: "",
          reminded: false,
          emailed: false,
        };
        commit((current) => ({
          ...current,
          invoices: [invoice, ...current.invoices],
          audit: [
            { id: `l-${Date.now()}`, actor: actor, action: "Created invoice", target: `${invoice.number} · ${invoice.tenant}`, time: "Just now" },
            ...current.audit,
          ],
        }));
      },
      addNotice(draft) {
        const item = {
          id: `in-${Date.now()}`,
          title: draft.title.trim(),
          message: draft.message.trim(),
          body: draft.message.trim(),
          type: draft.type,
          tenant: draft.tenant,
          unread: true,
          when: "Just now",
          plan: "",
          expiry: "",
          amount: "",
          renewal: "",
          related: [],
        };
        commit((current) => ({
          ...current,
          inbox: [item, ...(current.inbox || [])],
          notifications: [{ id: `n-${Date.now()}`, title: item.title, detail: item.message, time: "Just now", unread: true }, ...current.notifications],
          audit: [{ id: `l-${Date.now()}`, actor: actor, action: "Sent notification", target: item.title, time: "Just now" }, ...current.audit],
        }));
      },
      updateNotice(id, patch) {
        commit((current) => ({
          ...current,
          inbox: (current.inbox || []).map((item) => (item.id === id ? { ...item, ...patch } : item)),
        }));
      },
      deleteNotice(id) {
        commit((current) => ({
          ...current,
          inbox: (current.inbox || []).filter((item) => item.id !== id),
          audit: [{ id: `l-${Date.now()}`, actor: actor, action: "Deleted notification", target: id, time: "Just now" }, ...current.audit],
        }));
      },
      updateInvoice(id, patch) {
        commit((current) => ({
          ...current,
          invoices: current.invoices.map((invoice) => (invoice.id === id ? { ...invoice, ...patch } : invoice)),
        }));
      },
      setPaymentStatus(id, status) {
        commit((current) => ({
          ...current,
          payments: current.payments.map((payment) => (payment.id === id ? { ...payment, status } : payment)),
          audit: [
            { id: `l-${Date.now()}`, actor: actor, action: "Updated payment", target: `${id} → ${status}`, time: "Just now" },
            ...current.audit,
          ],
        }));
      },
      markAllRead() {
        commit((current) => ({
          ...current,
          notifications: current.notifications.map((item) => ({ ...item, unread: false })),
        }));
      },
      markRead(id) {
        commit((current) => ({
          ...current,
          notifications: current.notifications.map((item) => (item.id === id ? { ...item, unread: false } : item)),
        }));
      },
      addSupportTicket(draft) {
        const item = {
          id: `ts-${Date.now()}`,
          number: "TS-0001",
          subject: draft.subject.trim(),
          tenant: draft.tenant,
          priority: draft.priority,
          status: "Open",
          assignee: draft.assignee,
          when: "Just now",
          category: draft.category,
          reporter: actor,
          sla: "4 hours",
          overdue: false,
          description: draft.description.trim(),
          activity: [{ title: "Ticket opened", detail: `Created by ${actor}`, when: "Just now" }],
          attachments: [],
        };
        commit((current) => {
          item.number = `TS-${String((current.tickets || []).length + (current.ticketExtra || []).length + 1).padStart(4, "0")}`;
          return {
            ...current,
            ticketExtra: [item, ...(current.ticketExtra || [])],
            audit: [{ id: `l-${Date.now()}`, actor: actor, action: "Opened ticket", target: item.subject, time: "Just now" }, ...current.audit],
          };
        });
      },
      updateSupportTicket(id, patch) {
        commit((current) => ({
          ...current,
          ticketEdits: { ...(current.ticketEdits || {}), [id]: { ...(current.ticketEdits?.[id] || {}), ...patch } },
          ticketExtra: (current.ticketExtra || []).map((item) => (item.id === id ? { ...item, ...patch } : item)),
          audit: [{ id: `l-${Date.now()}`, actor: actor, action: "Updated ticket", target: `${id} → ${patch.status || patch.assignee || "note"}`, time: "Just now" }, ...current.audit],
        }));
      },
      setTicketStatus(id, status) {
        commit((current) => {
          const ticket = current.tickets.find((item) => item.id === id);
          return {
            ...current,
            tickets: current.tickets.map((item) => (item.id === id ? { ...item, status } : item)),
            audit: [
              { id: `l-${Date.now()}`, actor: actor, action: "Updated ticket", target: `${ticket?.subject || id} → ${status}`, time: "Just now" },
              ...current.audit,
            ],
          };
        });
      },
      setAccessFlag(role, key, on) {
        commit((current) => ({
          ...current,
          access: {
            ...current.access,
            matrix: { ...current.access.matrix, [role]: { ...current.access.matrix?.[role], [key]: on } },
          },
        }));
      },
      addAccessRole(name) {
        const role = String(name || "").trim();
        if (!role) return;
        commit((current) => {
          if (current.access?.matrix?.[role]) return current;
          const template = current.access?.matrix?.Viewer || {};
          return {
            ...current,
            access: {
              ...current.access,
              matrix: { ...current.access.matrix, [role]: { ...template } },
            },
            audit: [{ id: `l-${Date.now()}`, actor: actor, action: "Created role", target: role, time: "Just now" }, ...current.audit],
          };
        });
      },
      setSessionRole(email, role) {
        commit((current) => ({
          ...current,
          access: { ...current.access, roleByEmail: { ...(current.access?.roleByEmail || {}), [email]: role } },
        }));
      },
      addHelpTicket(ticket) {
        commit((current) => ({
          ...current,
          helpTickets: [ticket, ...(current.helpTickets || [])],
          audit: [{ id: `l-${Date.now()}`, actor: actor, action: "Submitted support ticket", target: ticket.id, time: "Just now" }, ...current.audit],
        }));
      },
      saveAccount(account) {
        commit((current) => ({
          ...current,
          account,
          audit: [{ id: `l-${Date.now()}`, actor: actor, action: "Updated account", target: account.name, time: "Just now" }, ...current.audit],
        }));
      },
      saveOrgProfile(profile) {
        commit((current) => ({
          ...current,
          orgProfile: profile,
          audit: [{ id: `l-${Date.now()}`, actor: actor, action: "Updated organization settings", target: profile.name, time: "Just now" }, ...current.audit],
        }));
      },
      saveSettings(settings) {
        const entry = {
          id: `al-${Date.now()}`,
          when: "Just now",
          user: actor,
          role: "Super Admin",
          action: "Settings Updated",
          details: `Updated ${settings.platformName}`,
          description: `Updated platform settings for ${settings.platformName}`,
          tenant: "—",
          tenantLink: "—",
          ip: "103.21.45.44",
          status: "Success",
          agent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/118.0",
          extra: {},
          changes: [{ field: "Platform Name", from: "—", to: settings.platformName }],
          tab: "admin",
          admin: true,
          dataChange: true,
          security: false,
          failed: false,
        };
        commit((current) => ({
          ...current,
          settings,
          auditExtra: [entry, ...(current.auditExtra || [])],
          audit: [
            { id: `l-${Date.now()}`, actor: actor, action: "Updated platform settings", target: settings.platformName, time: "Just now" },
            ...current.audit,
          ],
        }));
      },
      noteAction(action, target) {
        const entry = {
          id: `al-${Date.now()}`,
          when: "Just now",
          user: actor,
          role: "Super Admin",
          action,
          details: target,
          description: target,
          tenant: "—",
          tenantLink: "—",
          ip: "103.21.45.67",
          status: "Success",
          agent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/118.0",
          extra: {},
          changes: [],
          tab: "system",
          admin: true,
          dataChange: false,
          security: false,
          failed: false,
        };
        commit((current) => ({
          ...current,
          auditExtra: [entry, ...(current.auditExtra || [])],
          audit: [
            { id: `l-${Date.now()}`, actor: actor, action, target, time: "Just now" },
            ...current.audit,
          ],
        }));
      },
    };
  }, [state]);

  return <PlatformContext.Provider value={{ ...api, ready }}>{children}</PlatformContext.Provider>;
}

export function usePlatform() {
  return useContext(PlatformContext);
}
