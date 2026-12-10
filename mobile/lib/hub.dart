import 'package:flutter/material.dart';

import 'session.dart';

class Ats {
  static const blue = Color(0xFF2F6BFF);
  static const navy = Color(0xFF0C1B33);
  static const ink = Color(0xFF0F172A);
  static const muted = Color(0xFF64748B);
  static const line = Color(0xFFE2E8F0);
  static const bg = Color(0xFFF4F7FB);
  static const green = Color(0xFF16A34A);
  static const red = Color(0xFFDC2626);
  static const orange = Color(0xFFEA580C);
}

class WorkTask {
  WorkTask(this.title, this.priority, this.due, {this.done = false, this.mine = true});

  final String title;
  final String priority;
  final String due;
  bool done;
  bool mine;
}

class Note {
  Note(this.title, this.body, this.time, {this.unread = true});

  final String title;
  final String body;
  final String time;
  bool unread;
}

class FeatureIdea {
  FeatureIdea(this.title, this.detail, this.status);

  final String title;
  final String detail;
  final String status;
}

class WorkspaceUser {
  WorkspaceUser({
    required this.name,
    required this.email,
    this.phone = '',
    this.role = 'Team Member',
    this.department = 'Management',
    this.status = 'Active',
  });

  String name;
  String email;
  String phone;
  String role;
  String department;
  String status;
}

class OrgSettings {
  String name = '';
  String shortName = '';
  String industry = 'Construction & Infrastructure';
  String companyType = 'Private Limited';
  String description = '';
  String gst = '';
  String pan = '';
  String cin = '';
  String address = '';
  String website = '';
  String currency = 'INR - Indian Rupee (₹)';
  String timezone = '(GMT+05:30) Asia/Kolkata';
  String dateFormat = 'DD/MM/YYYY';
  String timeFormat = '12 Hour (AM/PM)';
  String contactName = '';
  String email = '';
  String phone = '';
  String altPhone = '';
  String contactAddress = '';
  String projectType = 'Construction';
  String projectCurrency = 'INR (₹)';
  String tax = '18';
  String paymentTerms = '30 Days';
  String language = 'English';
  String theme = 'Light';
  String pageSize = '10';
  String dashboard = 'Project Overview';
  String plan = '';
  int price = 0;
  final toggles = <String, bool>{
    'email': true,
    'sms': false,
    'whatsapp': false,
    'mfa': false,
    'allowProjects': true,
    'expenseApproval': true,
    'versioning': true,
    'backup': true,
  };
  final integrations = <String, bool>{
    'drive': false,
    'teams': false,
    'slack': false,
    'tally': false,
  };
}

class AccountSettings {
  String name = '';
  String email = '';
  String phone = '';
  String designation = '';
  String department = 'Management';
  String language = 'English';
  String timezone = '(GMT+05:30) Asia/Kolkata';
  String about = '';
  bool twoFactor = false;
  final links = <String, bool>{
    'google': false,
    'microsoft': false,
    'github': false,
    'linkedin': false,
    'slack': false,
  };
}

class HubParty {
  HubParty({
    required this.name,
    this.type = 'Client',
    this.contact = '',
    this.email = '',
    this.phone = '',
    this.city = '',
  });

  String name;
  String type;
  String contact;
  String email;
  String phone;
  String city;
}

class HubModel extends ChangeNotifier {
  HubModel() {
    _ensureAccess();
  }

  Session? session;
  Map<String, dynamic> state = {};
  String tenantId = '';
  bool loading = false;
  String? loadError;
  bool signedIn = false;
  bool dark = false;
  String page = 'home';
  String project = '';
  String recordKind = '';
  String recordId = '';
  bool offline = false;
  final org = OrgSettings();
  final account = AccountSettings();
  final users = <WorkspaceUser>[];
  final roles = <String>['Tenant Admin', 'Project Manager', 'Finance Manager', 'HR Manager', 'Team Member', 'Viewer'];
  final parties = <HubParty>[];
  static const workspacePages = [
    'Dashboard',
    'Parties',
    'Projects',
    'Planning',
    'Tasks',
    'BOQ',
    'Purchase Quote',
    'Sales Quote',
    'Billing',
    'Expenses',
    'Labour',
    'Team',
    'Documents',
    'Reports',
    'Settings',
    'Help',
  ];
  static const kindLabels = {
    'parties': 'Parties',
    'projects': 'Projects',
    'planning': 'Planning',
    'tasks': 'Tasks',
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
  };
  static const kindCollections = {
    'parties': 'parties',
    'projects': 'workProjects',
    'planning': 'planTasks',
    'tasks': 'workTasks',
    'boq': 'boqItems',
    'purchase-quotes': 'purchaseQuotes',
    'sales-quotes': 'salesQuotes',
    'billing': 'clientInvoices',
    'payments': 'clientPayments',
    'contracts': 'clientContracts',
    'expenses': 'workExpenses',
    'labour': 'labourWorkers',
    'vendors': 'vendorInvoices',
    'team': 'teamMembers',
    'documents': 'projectDocuments',
  };
  final access = <String, Map<String, bool>>{};

  final tasks = <WorkTask>[];

  final notes = <Note>[];

  final ideas = <FeatureIdea>[];

  int get unread => notes.where((item) => item.unread).length;

  String get tenantName {
    final match = rows('tenants').where((item) => '${item['id']}' == tenantId);
    if (match.isEmpty) return '';
    return '${match.first['name'] ?? ''}';
  }

  List<Map<String, dynamic>> rows(String key) {
    final raw = state[key];
    if (raw is! List) return [];
    return [
      for (final item in raw)
        if (item is Map) Map<String, dynamic>.from(item),
    ];
  }

  List<Map<String, dynamic>> mine(String key) {
    final all = rows(key);
    if (tenantId.isEmpty) return all;
    return [
      for (final item in all)
        if ('${item['ownerId'] ?? item['tenantId'] ?? ''}'.isEmpty || '${item['ownerId'] ?? item['tenantId']}' == tenantId) item,
    ];
  }

  List<Map<String, dynamic>> records(String kind) {
    final collection = kindCollections[kind] ?? kind;
    final extra = kind == 'vendors' ? mine('vendorDirectory') : const <Map<String, dynamic>>[];
    return [...mine(collection), ...extra];
  }

  Map<String, dynamic>? find(String kind, String id) {
    if (id.isEmpty) return null;
    for (final item in records(kind)) {
      if ('${item['id']}' == id) return item;
    }
    return null;
  }

  Map<String, dynamic>? get currentProject {
    final id = recordKind == 'projects' ? recordId : project;
    return find('projects', id) ?? (mine('workProjects').isEmpty ? null : mine('workProjects').first);
  }

  void go(String next, {String? project, String? recordId, String? kind}) {
    page = next;
    if (project != null) this.project = project;
    if (next == 'record' || next == 'project') {
      if (kind != null) recordKind = kind;
      if (recordId != null) this.recordId = recordId;
    } else {
      recordKind = kind ?? next;
      this.recordId = '';
    }
    notifyListeners();
  }

  void open(String kind, Map<String, dynamic> item) {
    final id = '${item['id'] ?? ''}';
    if (kind == 'projects') {
      go('project', project: id, recordId: id, kind: 'projects');
      return;
    }
    go('record', recordId: id, kind: kind);
  }

  void back() {
    final list = recordKind.isEmpty ? 'home' : recordKind;
    go(list == 'projects' ? 'projects' : list);
  }

  Future<void> load() async {
    final current = session;
    if (current == null) return;
    loading = true;
    loadError = null;
    notifyListeners();
    try {
      final body = await current.request('GET', '/hub/state/');
      final map = body is Map ? Map<String, dynamic>.from(body) : <String, dynamic>{};
      state = Map<String, dynamic>.from(map['state'] is Map ? map['state'] as Map : map);
      _pickTenant(current.user);
      _syncLocal();
      offline = false;
    } catch (err) {
      loadError = err.toString();
      offline = true;
    } finally {
      loading = false;
      notifyListeners();
    }
  }

  void _pickTenant(Map<String, dynamic>? user) {
    final tenants = rows('tenants');
    final email = '${user?['email'] ?? ''}'.toLowerCase();
    final byEmail = tenants.where((item) => '${item['adminEmail'] ?? ''}'.toLowerCase() == email);
    tenantId = '${state['workspaceTenantId'] ?? ''}';
    if (byEmail.isNotEmpty) {
      tenantId = '${byEmail.first['id']}';
    } else if (tenantId.isEmpty && tenants.isNotEmpty) {
      tenantId = '${tenants.first['id']}';
    }
  }

  void _syncLocal() {
    parties
      ..clear()
      ..addAll([
        for (final item in mine('parties'))
          HubParty(
            name: '${item['name'] ?? ''}',
            type: '${item['type'] ?? 'Client'}',
            contact: '${item['contact'] ?? ''}',
            email: '${item['email'] ?? ''}',
            phone: '${item['phone'] ?? ''}',
            city: '${item['city'] ?? ''}',
          ),
      ]);
    tasks
      ..clear()
      ..addAll([
        for (final item in mine('workTasks'))
          WorkTask(
            '${item['name'] ?? item['title'] ?? ''}',
            '${item['priority'] ?? 'Medium'}',
            prettyDate('${item['end'] ?? item['due'] ?? ''}'),
            done: '${item['status']}' == 'Completed',
            mine: true,
          ),
      ]);
    notes
      ..clear()
      ..addAll([
        for (final item in rows('notifications').take(20))
          Note('${item['title'] ?? item['name'] ?? 'Update'}', '${item['body'] ?? item['detail'] ?? item['message'] ?? ''}', '${item['when'] ?? item['time'] ?? ''}', unread: item['unread'] != false),
      ]);
  }

  Future<void> persist(Map<String, dynamic> patch) async {
    final current = session;
    if (current == null) return;
    try {
      await current.request('PATCH', '/hub/state/', body: patch);
    } catch (_) {}
  }

  void signIn() {
    signedIn = true;
    offline = false;
    page = 'home';
    _ensureAccess();
    notifyListeners();
    load();
  }

  void _ensureAccess() {
    for (final role in roles) {
      access.putIfAbsent(role, () {
        return {for (final page in workspacePages) page: role == 'Tenant Admin'};
      });
    }
  }

  void saveOrg() => notifyListeners();

  void saveAccount() => notifyListeners();

  void setToggle(String key, bool value) {
    org.toggles[key] = value;
    notifyListeners();
  }

  void setIntegration(String key, bool value) {
    org.integrations[key] = value;
    notifyListeners();
  }

  void setPlan(String name, int price) {
    org.plan = name;
    org.price = price;
    notifyListeners();
  }

  void addParty(HubParty party) {
    parties.add(party);
    final row = {
      'id': 'pty-${DateTime.now().millisecondsSinceEpoch}',
      'ownerId': tenantId,
      'name': party.name,
      'type': party.type,
      'contact': party.contact,
      'email': party.email,
      'phone': party.phone,
      'city': party.city,
    };
    state['parties'] = [...rows('parties'), row];
    notifyListeners();
    persist({'parties': state['parties']});
  }

  void addUser(WorkspaceUser user) {
    users.add(user);
    notifyListeners();
  }

  void addRole(String name) {
    final role = name.trim();
    if (role.isEmpty || roles.contains(role)) return;
    roles.add(role);
    _ensureAccess();
    notifyListeners();
  }

  void setAccess(String role, String page, bool value) {
    _ensureAccess();
    access[role]?[page] = value;
    notifyListeners();
  }

  void signOut() {
    signedIn = false;
    notifyListeners();
  }

  void showOffline() {
    signedIn = true;
    offline = true;
    page = 'offline';
    notifyListeners();
  }

  void toggleDark() {
    dark = !dark;
    notifyListeners();
  }

  void addTask(String title, String priority) {
    tasks.insert(0, WorkTask(title, priority, 'Due 24 Oct 2026'));
    final projectRow = currentProject;
    final row = {
      'id': 'wt-${DateTime.now().millisecondsSinceEpoch}',
      'ownerId': tenantId,
      'projectId': projectRow?['id'],
      'project': projectRow?['name'] ?? '',
      'name': title,
      'priority': priority,
      'status': 'Pending',
      'progress': 0,
      'end': DateTime.now().toIso8601String().substring(0, 10),
    };
    state['workTasks'] = [...rows('workTasks'), row];
    notifyListeners();
    persist({'workTasks': state['workTasks']});
  }

  void toggleTask(WorkTask task) {
    task.done = !task.done;
    notifyListeners();
  }

  void read(Note note) {
    note.unread = false;
    notifyListeners();
  }

  void addIdea(String title) {
    ideas.insert(0, FeatureIdea(title, 'Sent from the phone app.', 'Planned'));
    notifyListeners();
  }
}

class HubScope extends InheritedNotifier<HubModel> {
  const HubScope({super.key, required HubModel model, required super.child}) : super(notifier: model);

  static HubModel of(BuildContext context) {
    final scope = context.dependOnInheritedWidgetOfExactType<HubScope>();
    assert(scope != null, 'HubScope is missing');
    return scope!.notifier!;
  }
}

class LogoMark extends StatelessWidget {
  const LogoMark({super.key, this.size = 56, this.onDark = false});

  final double size;
  final bool onDark;

  @override
  Widget build(BuildContext context) {
    return CustomPaint(
      size: Size.square(size),
      painter: _LogoPainter(onDark: onDark),
    );
  }
}

class _LogoPainter extends CustomPainter {
  _LogoPainter({required this.onDark});

  final bool onDark;

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..shader = const LinearGradient(
        colors: [Color(0xFF93C5FD), Color(0xFF2F6BFF), Color(0xFF1D4ED8)],
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
      ).createShader(Offset.zero & size);
    final path = Path()
      ..moveTo(size.width / 2, size.height * 0.06)
      ..lineTo(size.width * 0.92, size.height * 0.88)
      ..lineTo(size.width * 0.08, size.height * 0.88)
      ..close();
    canvas.drawPath(path, paint);
    final stroke = Paint()
      ..color = Colors.white
      ..style = PaintingStyle.stroke
      ..strokeWidth = size.width * 0.06
      ..strokeCap = StrokeCap.round;
    canvas.drawArc(
      Rect.fromLTWH(size.width * 0.22, size.height * 0.34, size.width * 0.56, size.height * 0.36),
      3.4,
      2.6,
      false,
      stroke,
    );
  }

  @override
  bool shouldRepaint(covariant _LogoPainter oldDelegate) => oldDelegate.onDark != onDark;
}

class SoftCard extends StatelessWidget {
  const SoftCard({super.key, required this.child, this.padding = const EdgeInsets.all(14), this.onTap, this.color});

  final Widget child;
  final EdgeInsets padding;
  final VoidCallback? onTap;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    final card = Material(
      color: color ?? Theme.of(context).cardColor,
      borderRadius: BorderRadius.circular(16),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(16),
        child: Padding(padding: padding, child: child),
      ),
    );
    return Container(
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Theme.of(context).dividerColor.withValues(alpha: 0.5)),
      ),
      child: card,
    );
  }
}

class Pill extends StatelessWidget {
  const Pill(this.label, this.color, {super.key});

  final String label;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(color: color.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(99)),
      child: Text(label, style: TextStyle(color: color, fontSize: 12, fontWeight: FontWeight.w700)),
    );
  }
}

class SearchBox extends StatelessWidget {
  const SearchBox({super.key, required this.hint, required this.onChanged});

  final String hint;
  final ValueChanged<String> onChanged;

  @override
  Widget build(BuildContext context) {
    return TextField(
      onChanged: onChanged,
      decoration: InputDecoration(
        hintText: hint,
        prefixIcon: const Icon(Icons.search),
        filled: true,
        fillColor: Theme.of(context).cardColor,
        isDense: true,
        contentPadding: const EdgeInsets.symmetric(vertical: 12),
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: Ats.line)),
        enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: Ats.line)),
      ),
    );
  }
}

class ChoiceRow extends StatelessWidget {
  const ChoiceRow({super.key, required this.items, required this.selected, required this.onPick});

  final List<String> items;
  final String selected;
  final ValueChanged<String> onPick;

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      child: Row(
        children: [
          for (final item in items)
            Padding(
              padding: const EdgeInsets.only(right: 8),
              child: ChoiceChip(
                label: Text(item),
                selected: selected == item,
                onSelected: (_) => onPick(item),
                selectedColor: Ats.blue,
                labelStyle: TextStyle(color: selected == item ? Colors.white : Ats.ink, fontWeight: FontWeight.w600),
              ),
            ),
        ],
      ),
    );
  }
}

class StatTile extends StatelessWidget {
  const StatTile({super.key, required this.label, required this.value, required this.color});

  final String label;
  final String value;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return SoftCard(
      padding: const EdgeInsets.all(12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(value, style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800, color: color)),
          const SizedBox(height: 2),
          Text(label, style: const TextStyle(color: Ats.muted, fontSize: 12)),
        ],
      ),
    );
  }
}

class PersonTile extends StatelessWidget {
  const PersonTile({super.key, required this.name, required this.role, required this.trailing, this.color = Ats.blue, this.onTap});

  final String name;
  final String role;
  final String trailing;
  final Color color;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return ListTile(
      contentPadding: EdgeInsets.zero,
      dense: true,
      onTap: onTap,
      leading: CircleAvatar(backgroundColor: color.withValues(alpha: 0.15), child: Text(name.isEmpty ? '?' : name.characters.first, style: TextStyle(color: color, fontWeight: FontWeight.w800))),
      title: Text(name, style: const TextStyle(fontWeight: FontWeight.w700)),
      subtitle: Text(role),
      trailing: Text(trailing, style: const TextStyle(fontWeight: FontWeight.w700)),
    );
  }
}

class CompactRow extends StatelessWidget {
  const CompactRow({super.key, required this.title, this.subtitle, this.trailing, this.onTap});

  final String title;
  final String? subtitle;
  final Widget? trailing;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Theme.of(context).cardColor,
      child: InkWell(
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
          decoration: BoxDecoration(border: Border(bottom: BorderSide(color: Theme.of(context).dividerColor.withValues(alpha: 0.6)))),
          child: Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(title, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
                    if (subtitle != null && subtitle!.isNotEmpty) Text(subtitle!, style: const TextStyle(color: Ats.muted, fontSize: 12)),
                  ],
                ),
              ),
              if (trailing != null) trailing!,
              const Icon(Icons.chevron_right, color: Ats.muted, size: 18),
            ],
          ),
        ),
      ),
    );
  }
}

class MenuRow extends StatelessWidget {
  const MenuRow({super.key, required this.icon, required this.title, required this.subtitle, required this.onTap, this.color = Ats.blue});

  final IconData icon;
  final String title;
  final String subtitle;
  final VoidCallback onTap;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return ListTile(
      onTap: onTap,
      leading: CircleAvatar(backgroundColor: color.withValues(alpha: 0.12), child: Icon(icon, color: color, size: 20)),
      title: Text(title, style: const TextStyle(fontWeight: FontWeight.w700)),
      subtitle: Text(subtitle),
      trailing: const Icon(Icons.chevron_right),
    );
  }
}

String money(int value) => '₹${_indian(value.abs().toString())}';

String rupees(dynamic value) {
  if (value is num) return money(value.round());
  final parsed = num.tryParse('$value');
  return parsed == null ? '$value' : money(parsed.round());
}

String prettyDate(String value) {
  final match = RegExp(r'^(\d{4})-(\d{2})-(\d{2})').firstMatch(value);
  if (match == null) return value;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  final month = int.parse(match.group(2)!);
  return '${match.group(3)} ${months[month - 1]} ${match.group(1)}';
}

String recordTitle(Map<String, dynamic> item) {
  for (final key in ['name', 'code', 'receipt', 'description', 'title']) {
    final value = '${item[key] ?? ''}'.replaceAll(RegExp(r'\s+'), ' ').trim();
    if (value.isEmpty) continue;
    if (value.length <= 48) return value;
    final cut = value.substring(0, 48);
    final space = cut.lastIndexOf(' ');
    return space > 24 ? cut.substring(0, space) : cut;
  }
  return 'Details';
}

String recordSubtitle(Map<String, dynamic> item) {
  return [item['code'], item['client'], item['project'], item['vendor'], item['status']].where((part) => '$part'.trim().isNotEmpty).join(' · ');
}

Color statusColor(String status) {
  switch (status) {
    case 'Completed':
    case 'Paid':
    case 'Active':
    case 'Allocated':
    case 'Approved':
      return Ats.green;
    case 'Overdue':
    case 'Delayed':
      return Ats.red;
    case 'Pending':
    case 'On Hold':
    case 'Partially Paid':
      return Ats.orange;
    default:
      return Ats.blue;
  }
}

List<MapEntry<String, String>> recordFacts(Map<String, dynamic> item) {
  const skip = {
    'id',
    'ownerId',
    'added',
    'partyId',
    'projectId',
    'vendorId',
    'files',
    'comments',
    'history',
    'attachments',
    'notes',
    'payments',
    'approvals',
    'orders',
    'deliveries',
    'quotes',
    'subtasks',
    'milestones',
    'tasks',
    'team',
    'docs',
    'skills',
    'projects',
    'advances',
    'deductions',
  };
  final facts = <MapEntry<String, String>>[];
  item.forEach((key, value) {
    if (skip.contains(key) || value == null || value is Map || (value is List && value.isNotEmpty && value.first is! String)) return;
    var text = '$value';
    if (value is List) text = value.join(', ');
    if (text.isEmpty) text = '—';
    if (value is num && RegExp(r'amount|value|rate|cost|salary|balance|paid|received|gst|credit|outstanding|total|wage', caseSensitive: false).hasMatch(key)) {
      text = rupees(value);
    } else if (text.startsWith(RegExp(r'\d{4}-\d{2}-\d{2}'))) {
      text = prettyDate(text);
    }
    final label = key.replaceAllMapped(RegExp(r'[A-Z]'), (match) => ' ${match[0]}');
    facts.add(MapEntry(label[0].toUpperCase() + label.substring(1), text));
  });
  return facts;
}

String _indian(String digits) {
  if (digits.length <= 3) return digits;
  final head = digits.substring(0, digits.length - 3);
  final tail = digits.substring(digits.length - 3);
  final parts = <String>[];
  var rest = head;
  while (rest.length > 2) {
    parts.insert(0, rest.substring(rest.length - 2));
    rest = rest.substring(0, rest.length - 2);
  }
  if (rest.isNotEmpty) parts.insert(0, rest);
  return '${parts.join(',')},$tail';
}
