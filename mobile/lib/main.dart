import 'package:flutter/material.dart';

import 'hub.dart';
import 'screens/auth.dart';
import 'screens/detail.dart';
import 'screens/lists.dart';
import 'screens/more.dart';
import 'screens/work.dart';
import 'session.dart';
import 'ui.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const AtsApp());
}

class AtsApp extends StatefulWidget {
  const AtsApp({super.key});

  @override
  State<AtsApp> createState() => _AtsAppState();
}

class _AtsAppState extends State<AtsApp> {
  final session = Session();
  final hub = HubModel();
  bool splash = true;

  @override
  void initState() {
    super.initState();
    session.addListener(_changed);
    hub.addListener(_changed);
    session.restore().whenComplete(() {
      hub.session = session;
      if (session.user != null) hub.signIn();
    });
  }

  void _changed() {
    if (mounted) setState(() {});
  }

  @override
  void dispose() {
    session.removeListener(_changed);
    hub.removeListener(_changed);
    session.dispose();
    hub.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return SessionScope(
      session: session,
      child: HubScope(
        model: hub,
        child: MaterialApp(
          title: 'Project Hub',
          debugShowCheckedModeBanner: false,
          theme: _theme(false),
          darkTheme: _theme(true),
          themeMode: hub.dark ? ThemeMode.dark : ThemeMode.light,
          home: splash
              ? SplashScreen(onDone: () => setState(() => splash = false))
              : hub.signedIn
                  ? const HubShell()
                  : const LoginScreen(),
        ),
      ),
    );
  }
}

ThemeData _theme(bool dark) {
  final scheme = ColorScheme.fromSeed(seedColor: Ats.blue, brightness: dark ? Brightness.dark : Brightness.light, primary: Ats.blue);
  return ThemeData(
    useMaterial3: true,
    brightness: dark ? Brightness.dark : Brightness.light,
    colorScheme: scheme,
    scaffoldBackgroundColor: dark ? const Color(0xFF0B1220) : Ats.bg,
    cardColor: dark ? const Color(0xFF152033) : Colors.white,
    dividerColor: dark ? const Color(0xFF243044) : Ats.line,
    appBarTheme: AppBarTheme(backgroundColor: dark ? const Color(0xFF0B1220) : Ats.bg, foregroundColor: dark ? Colors.white : Ats.ink, elevation: 0, scrolledUnderElevation: 0),
    filledButtonTheme: FilledButtonThemeData(style: FilledButton.styleFrom(backgroundColor: Ats.blue, foregroundColor: Colors.white, minimumSize: const Size.fromHeight(48))),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: dark ? const Color(0xFF152033) : Colors.white,
      border: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: Ats.line)),
    ),
    navigationBarTheme: NavigationBarThemeData(
      indicatorColor: Ats.blue.withValues(alpha: 0.15),
      labelTextStyle: WidgetStateProperty.all(const TextStyle(fontSize: 11, fontWeight: FontWeight.w600)),
    ),
  );
}

class HubShell extends StatefulWidget {
  const HubShell({super.key});

  @override
  State<HubShell> createState() => _HubShellState();
}

class _HubShellState extends State<HubShell> {
  final key = GlobalKey<ScaffoldState>();

  static const titles = {
    'home': 'Dashboard',
    'parties': 'Parties',
    'projects': 'Projects',
    'project': 'Project Details',
    'record': 'Details',
    'tasks': 'Tasks',
    'gantt': 'Planning',
    'milestones': 'Milestones',
    'boq': 'BOQ',
    'purchase-quotes': 'Purchase Quote',
    'sales-quotes': 'Sales Quote',
    'billing': 'Billing',
    'payments': 'Payments',
    'contracts': 'Contracts',
    'expenses': 'Expenses',
    'labour': 'Labour',
    'vendors': 'Vendors',
    'team': 'Team',
    'documents': 'Documents',
    'reports': 'Reports',
    'settings': 'Settings',
    'account': 'My Account',
    'help': 'Help & Support',
    'releases': "What's New",
    'features': 'Feature Requests',
    'notifications': 'Notifications',
    'offline': 'Offline Mode',
  };

  @override
  Widget build(BuildContext context) {
    final hub = HubScope.of(context);
    final index = switch (hub.page) {
      'home' => 0,
      'parties' => 1,
      'projects' || 'project' => 2,
      'tasks' => 3,
      'record' => switch (hub.recordKind) {
        'parties' => 1,
        'projects' => 2,
        'tasks' => 3,
        _ => 4,
      },
      _ => 4,
    };
    final title = hub.page == 'record' ? (HubModel.kindLabels[hub.recordKind] ?? 'Details') : (titles[hub.page] ?? 'Project Hub');
    return Scaffold(
      key: key,
      appBar: hub.page == 'home'
          ? null
          : AppBar(
              leading: hub.page == 'record' || hub.page == 'project'
                  ? IconButton(icon: const Icon(Icons.arrow_back), onPressed: hub.back)
                  : null,
              title: Text(title),
              actions: [
                IconButton(onPressed: () => hub.go('notifications'), icon: Badge(isLabelVisible: hub.unread > 0, label: Text('${hub.unread}'), child: const Icon(Icons.notifications_none))),
              ],
            ),
      drawer: const HubDrawer(),
      body: SafeArea(child: _page(hub.page)),
      floatingActionButton: hub.page == 'parties'
          ? FloatingActionButton(onPressed: () => showAddPartySheet(context, hub), child: const Icon(Icons.add))
          : hub.page == 'tasks'
          ? FloatingActionButton(onPressed: () => _addTask(context, hub), child: const Icon(Icons.add))
          : hub.page == 'features'
              ? FloatingActionButton(onPressed: () => _addIdea(context, hub), child: const Icon(Icons.add))
              : null,
      bottomNavigationBar: NavigationBar(
        selectedIndex: index,
        onDestinationSelected: (value) {
          if (value == 4) {
            key.currentState?.openDrawer();
            return;
          }
          hub.go(const ['home', 'parties', 'projects', 'tasks'][value]);
        },
        destinations: const [
          NavigationDestination(icon: Icon(Icons.home_outlined), selectedIcon: Icon(Icons.home), label: 'Home'),
          NavigationDestination(icon: Icon(Icons.handshake_outlined), selectedIcon: Icon(Icons.handshake), label: 'Parties'),
          NavigationDestination(icon: Icon(Icons.apartment_outlined), selectedIcon: Icon(Icons.apartment), label: 'Projects'),
          NavigationDestination(icon: Icon(Icons.checklist_outlined), selectedIcon: Icon(Icons.checklist), label: 'Tasks'),
          NavigationDestination(icon: Icon(Icons.menu), label: 'More'),
        ],
      ),
    );
  }

  Widget _page(String page) {
    return switch (page) {
      'home' => const DashboardScreen(),
      'parties' => const PartiesScreen(),
      'projects' => const ProjectsScreen(),
      'project' => const ProjectScreen(),
      'record' => const RecordScreen(),
      'tasks' => const TasksScreen(),
      'gantt' => const GanttScreen(),
      'milestones' => const MilestonesScreen(),
      'boq' => const BoqScreen(),
      'purchase-quotes' => const PurchaseQuotesScreen(),
      'sales-quotes' => const SalesQuotesScreen(),
      'billing' => const BillingScreen(),
      'payments' => const PaymentsScreen(),
      'contracts' => const ContractsScreen(),
      'expenses' => const ExpensesScreen(),
      'labour' => const LabourScreen(),
      'vendors' => const VendorsScreen(),
      'team' => const TeamScreen(),
      'documents' => const DocumentsScreen(),
      'reports' => const ReportsScreen(),
      'settings' => const SettingsScreen(),
      'account' => const AccountScreen(),
      'help' => const HelpScreen(),
      'releases' => const ReleasesScreen(),
      'features' => const FeaturesScreen(),
      'notifications' => const NotesScreen(),
      'offline' => const OfflineScreen(),
      _ => const DashboardScreen(),
    };
  }

  Future<void> _addTask(BuildContext context, HubModel hub) async {
    final title = TextEditingController();
    var priority = 'Medium';
    final saved = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('New task'),
        content: StatefulBuilder(
          builder: (context, setLocal) => Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(controller: title, decoration: const InputDecoration(labelText: 'Task')),
              const SizedBox(height: 8),
              DropdownButton<String>(
                isExpanded: true,
                value: priority,
                items: const [
                  DropdownMenuItem(value: 'High', child: Text('High')),
                  DropdownMenuItem(value: 'Medium', child: Text('Medium')),
                  DropdownMenuItem(value: 'Low', child: Text('Low')),
                ],
                onChanged: (value) => setLocal(() => priority = value ?? priority),
              ),
            ],
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Cancel')),
          FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('Add')),
        ],
      ),
    );
    if (saved == true && title.text.trim().isNotEmpty) hub.addTask(title.text.trim(), priority);
  }

  Future<void> _addIdea(BuildContext context, HubModel hub) async {
    final title = TextEditingController();
    final saved = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Request a feature'),
        content: TextField(controller: title, decoration: const InputDecoration(labelText: 'Feature')),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Cancel')),
          FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('Send')),
        ],
      ),
    );
    if (saved == true && title.text.trim().isNotEmpty) hub.addIdea(title.text.trim());
  }
}

class HubDrawer extends StatelessWidget {
  const HubDrawer({super.key});

  static const items = [
    ['home', 'Dashboard', Icons.home],
    ['parties', 'Parties', Icons.handshake_outlined],
    ['projects', 'Projects', Icons.apartment],
    ['gantt', 'Planning', Icons.account_tree],
    ['tasks', 'Tasks', Icons.checklist],
    ['milestones', 'Milestones', Icons.flag],
    ['boq', 'BOQ', Icons.inventory_2],
    ['purchase-quotes', 'Purchase Quote', Icons.request_quote_outlined],
    ['sales-quotes', 'Sales Quote', Icons.sell_outlined],
    ['billing', 'Billing', Icons.receipt_long],
    ['payments', 'Payments', Icons.payments],
    ['contracts', 'Contracts', Icons.description],
    ['expenses', 'Expenses', Icons.account_balance_wallet],
    ['labour', 'Labour', Icons.engineering],
    ['vendors', 'Vendors', Icons.store],
    ['team', 'Team', Icons.groups],
    ['documents', 'Documents', Icons.folder],
    ['reports', 'Reports', Icons.insights],
    ['account', 'My Account', Icons.person],
    ['settings', 'Settings', Icons.settings],
    ['help', 'Help & Support', Icons.support_agent],
    ['releases', "What's New", Icons.campaign],
    ['features', 'Feature Requests', Icons.lightbulb],
    ['notifications', 'Notifications', Icons.notifications],
  ];

  @override
  Widget build(BuildContext context) {
    final hub = HubScope.of(context);
    return Drawer(
      backgroundColor: Ats.navy,
      child: SafeArea(
        child: ListView(
          padding: const EdgeInsets.symmetric(vertical: 12),
          children: [
            Builder(
              builder: (context) {
                final user = SessionScope.maybeOf(context)?.user;
                final name = '${user?['first_name'] ?? ''} ${user?['last_name'] ?? ''}'.trim();
                final label = name.isEmpty ? (user?['email']?.toString() ?? 'Account') : name;
                final role = '${user?['role'] ?? 'Workspace'}';
                return ListTile(
                  leading: CircleAvatar(child: Text(label.characters.first.toUpperCase())),
                  title: Text(label, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w800)),
                  subtitle: Text(role, style: const TextStyle(color: Colors.white70)),
                );
              },
            ),
            for (final item in items)
              ListTile(
                leading: Icon(item[2] as IconData, color: Colors.white),
                title: Text(item[1] as String, style: const TextStyle(color: Colors.white)),
                selected: hub.page == item[0],
                selectedTileColor: Ats.blue,
                onTap: () {
                  Navigator.pop(context);
                  hub.go(item[0] as String);
                },
              ),
            ListTile(
              leading: const Icon(Icons.language, color: Colors.white),
              title: const Text('Language', style: TextStyle(color: Colors.white)),
              subtitle: const Text('English', style: TextStyle(color: Colors.white70)),
              onTap: () {
                showDialog<void>(
                  context: context,
                  builder: (context) => SimpleDialog(
                    title: const Text('Language'),
                    children: [
                      SimpleDialogOption(onPressed: () => Navigator.pop(context), child: const Text('English')),
                      SimpleDialogOption(onPressed: () => Navigator.pop(context), child: const Text('Hindi')),
                    ],
                  ),
                );
              },
            ),
            SwitchListTile(
              secondary: const Icon(hubDarkIcon, color: Colors.white),
              title: Text(hub.dark ? 'Dark Mode' : 'Light Mode', style: const TextStyle(color: Colors.white)),
              value: hub.dark,
              onChanged: (_) => hub.toggleDark(),
            ),
          ],
        ),
      ),
    );
  }
}

const hubDarkIcon = Icons.dark_mode;
