import 'package:flutter/material.dart';

import '../hub.dart';
import '../session.dart';
import '../ui.dart';

const _settingsTabs = [
  'Organization',
  'Business',
  'Contact',
  'Projects',
  'Users',
  'Roles',
  'Approvals',
  'Notifications',
  'Security',
  'Integrations',
  'Preferences',
  'Plan',
];

class SettingsScreen extends StatefulWidget {
  const SettingsScreen({super.key});

  @override
  State<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends State<SettingsScreen> {
  String section = 'Organization';
  final roleName = TextEditingController();

  @override
  void dispose() {
    roleName.dispose();
    super.dispose();
  }

  void _saved([String text = 'Settings saved.']) {
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(text)));
  }

  @override
  Widget build(BuildContext context) {
    final hub = HubScope.of(context);
    final org = hub.org;
    final orgName = org.name.isEmpty ? 'Not set' : org.name;
    final planName = org.plan.isEmpty ? 'No plan selected' : org.plan;
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 28),
      children: [
        Text('Settings', style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800)),
        const Text('Company, people, security, and plan for this workspace', style: TextStyle(color: Ats.muted)),
        const SizedBox(height: 12),
        Align(
          alignment: Alignment.centerLeft,
          child: OutlinedButton(onPressed: () => hub.go('account'), child: const Text('My Account')),
        ),
        const SizedBox(height: 12),
        Row(children: [
          Expanded(child: StatTile(label: 'Organization', value: orgName, color: Ats.blue)),
          const SizedBox(width: 10),
          Expanded(child: StatTile(label: 'People', value: '${hub.users.length}', color: Ats.green)),
        ]),
        const SizedBox(height: 10),
        Row(children: [
          Expanded(child: StatTile(label: 'Plan', value: planName, color: const Color(0xFF7C3AED))),
          const SizedBox(width: 10),
          Expanded(child: StatTile(label: 'Security', value: org.toggles['mfa'] == true ? '2FA on' : '2FA off', color: Ats.orange)),
        ]),
        const SizedBox(height: 14),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            for (final item in _settingsTabs)
              FilterChip(
                label: Text(item),
                selected: section == item,
                onSelected: (_) => setState(() => section = item),
                selectedColor: const Color(0xFFE8F0FF),
                checkmarkColor: Ats.blue,
                labelStyle: TextStyle(color: section == item ? Ats.blue : Ats.ink, fontWeight: FontWeight.w700),
              ),
          ],
        ),
        const SizedBox(height: 14),
        if (section == 'Organization') _orgForm(hub),
        if (section == 'Business') _businessForm(hub),
        if (section == 'Contact') _contactForm(hub),
        if (section == 'Projects') _projectsForm(hub),
        if (section == 'Users') _users(hub),
        if (section == 'Roles') _roles(hub),
        if (section == 'Approvals') _toggles(hub, [
          ['allowProjects', 'Users can create projects', 'Tenant admins can still create projects'],
          ['expenseApproval', 'Expenses need approval', 'Unapproved claims stay pending'],
        ]),
        if (section == 'Notifications') _toggles(hub, [
          ['email', 'Email', 'Invoices, tasks, and daily summaries'],
          ['sms', 'SMS', 'Urgent payment and site alerts'],
          ['whatsapp', 'WhatsApp', 'Approvals and delivery updates'],
        ]),
        if (section == 'Security') _toggles(hub, [
          ['mfa', 'Two-factor authentication', 'Ask for a second step at sign-in'],
          ['versioning', 'Document versioning', 'Keep earlier file versions'],
          ['backup', 'Daily backup', 'Copy workspace data every night'],
        ]),
        if (section == 'Integrations') _integrations(hub),
        if (section == 'Preferences') _preferences(hub),
        if (section == 'Plan') _plan(hub),
      ],
    );
  }

  Widget _card({required String title, required String detail, required List<Widget> children, VoidCallback? onSave}) {
    return SoftCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(title, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
          Text(detail, style: const TextStyle(color: Ats.muted)),
          const SizedBox(height: 14),
          ...children,
          if (onSave != null) ...[
            const SizedBox(height: 12),
            FilledButton(onPressed: onSave, child: const Text('Save changes')),
          ],
        ],
      ),
    );
  }

  Widget _field(String label, String value, ValueChanged<String> onChanged, {int lines = 1}) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: TextFormField(
        initialValue: value,
        minLines: lines,
        maxLines: lines,
        onChanged: onChanged,
        decoration: InputDecoration(labelText: label),
      ),
    );
  }

  Widget _pick(String label, String value, List<String> items, ValueChanged<String> onChanged) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: InputDecorator(
        decoration: InputDecoration(labelText: label),
        child: DropdownButtonHideUnderline(
          child: DropdownButton<String>(
            isExpanded: true,
            value: items.contains(value) ? value : items.first,
            items: [for (final item in items) DropdownMenuItem(value: item, child: Text(item))],
            onChanged: (next) {
              if (next != null) onChanged(next);
            },
          ),
        ),
      ),
    );
  }

  Widget _orgForm(HubModel hub) {
    final org = hub.org;
    return _card(
      title: 'Organization',
      detail: 'Name, industry, and logo shown across this workspace',
      onSave: () {
        hub.saveOrg();
        _saved();
      },
      children: [
        _field('Organization name', org.name, (value) => org.name = value),
        _field('Short name', org.shortName, (value) => org.shortName = value),
        _pick('Industry', org.industry, const ['Construction & Infrastructure', 'Real Estate', 'Infrastructure', 'IT Services'], (value) => setState(() => org.industry = value)),
        _pick('Company type', org.companyType, const ['Private Limited', 'Public Limited', 'LLP', 'Partnership'], (value) => setState(() => org.companyType = value)),
        _field('Description', org.description, (value) => org.description = value, lines: 3),
      ],
    );
  }

  Widget _businessForm(HubModel hub) {
    final org = hub.org;
    return _card(
      title: 'Business',
      detail: 'Tax, address, and locale',
      onSave: () {
        hub.saveOrg();
        _saved();
      },
      children: [
        _field('GSTIN', org.gst, (value) => org.gst = value),
        _field('PAN', org.pan, (value) => org.pan = value),
        _field('CIN', org.cin, (value) => org.cin = value),
        _field('Registered address', org.address, (value) => org.address = value, lines: 3),
        _field('Website', org.website, (value) => org.website = value),
        _pick('Currency', org.currency, const ['INR - Indian Rupee (₹)', 'USD - US Dollar (\$)'], (value) => setState(() => org.currency = value)),
        _pick('Time zone', org.timezone, const ['(GMT+05:30) Asia/Kolkata', '(GMT+00:00) UTC'], (value) => setState(() => org.timezone = value)),
        _pick('Date format', org.dateFormat, const ['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'], (value) => setState(() => org.dateFormat = value)),
        _pick('Time format', org.timeFormat, const ['12 Hour (AM/PM)', '24 Hour'], (value) => setState(() => org.timeFormat = value)),
      ],
    );
  }

  Widget _contactForm(HubModel hub) {
    final org = hub.org;
    return _card(
      title: 'Contact',
      detail: 'Who we reach for this workspace',
      onSave: () {
        hub.saveOrg();
        _saved();
      },
      children: [
        _field('Primary contact', org.contactName, (value) => org.contactName = value),
        _field('Email', org.email, (value) => org.email = value),
        _field('Phone', org.phone, (value) => org.phone = value),
        _field('Alternate phone', org.altPhone, (value) => org.altPhone = value),
        _field('Contact address', org.contactAddress, (value) => org.contactAddress = value, lines: 3),
      ],
    );
  }

  Widget _projectsForm(HubModel hub) {
    final org = hub.org;
    return _card(
      title: 'Project defaults',
      detail: 'Used when someone creates a new project',
      onSave: () {
        hub.saveOrg();
        _saved();
      },
      children: [
        _pick('Default type', org.projectType, const ['Construction', 'Interior', 'Infrastructure', 'Residential'], (value) => setState(() => org.projectType = value)),
        _pick('Default currency', org.projectCurrency, const ['INR (₹)', 'USD (\$)'], (value) => setState(() => org.projectCurrency = value)),
        _field('GST %', org.tax, (value) => org.tax = value),
        _pick('Payment terms', org.paymentTerms, const ['15 Days', '30 Days', '45 Days', '60 Days'], (value) => setState(() => org.paymentTerms = value)),
      ],
    );
  }

  Widget _users(HubModel hub) {
    return _card(
      title: 'Users',
      detail: 'Invite people and assign a role in this workspace',
      children: [
        Align(
          alignment: Alignment.centerLeft,
          child: FilledButton(onPressed: () => _addUser(hub), child: const Text('+ Add user')),
        ),
        const SizedBox(height: 8),
        if (hub.users.isEmpty) const Padding(padding: EdgeInsets.symmetric(vertical: 24), child: Center(child: Text('No users yet.', style: TextStyle(color: Ats.muted)))),
        for (final user in hub.users)
          ListTile(
            contentPadding: EdgeInsets.zero,
            title: Text(user.name, style: const TextStyle(fontWeight: FontWeight.w700)),
            subtitle: Text('${user.email}\n${user.role} · ${user.department}'),
            isThreeLine: true,
            trailing: Pill(user.status, Ats.green),
          ),
      ],
    );
  }

  Future<void> _addUser(HubModel hub) async {
    final name = TextEditingController();
    final email = TextEditingController();
    final phone = TextEditingController();
    var role = hub.roles.contains('Team Member') ? 'Team Member' : hub.roles.first;
    var department = 'Management';
    final saved = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Add user'),
        content: StatefulBuilder(
          builder: (context, setLocal) => SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                TextField(controller: name, decoration: const InputDecoration(labelText: 'Name')),
                const SizedBox(height: 8),
                TextField(controller: email, decoration: const InputDecoration(labelText: 'Email')),
                const SizedBox(height: 8),
                TextField(controller: phone, decoration: const InputDecoration(labelText: 'Phone')),
                const SizedBox(height: 8),
                DropdownButton<String>(
                  isExpanded: true,
                  value: role,
                  items: [for (final item in hub.roles) DropdownMenuItem(value: item, child: Text(item))],
                  onChanged: (value) => setLocal(() => role = value ?? role),
                ),
                DropdownButton<String>(
                  isExpanded: true,
                  value: department,
                  items: const [
                    DropdownMenuItem(value: 'Management', child: Text('Management')),
                    DropdownMenuItem(value: 'Planning', child: Text('Planning')),
                    DropdownMenuItem(value: 'Site Execution', child: Text('Site Execution')),
                    DropdownMenuItem(value: 'Design', child: Text('Design')),
                    DropdownMenuItem(value: 'Finance', child: Text('Finance')),
                    DropdownMenuItem(value: 'Human Resources', child: Text('Human Resources')),
                  ],
                  onChanged: (value) => setLocal(() => department = value ?? department),
                ),
              ],
            ),
          ),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Cancel')),
          FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('Add user')),
        ],
      ),
    );
    if (saved == true && name.text.trim().isNotEmpty && email.text.trim().isNotEmpty) {
      hub.addUser(WorkspaceUser(name: name.text.trim(), email: email.text.trim(), phone: phone.text.trim(), role: role, department: department));
      _saved('${name.text.trim()} added.');
    }
  }

  Widget _roles(HubModel hub) {
    return _card(
      title: 'Roles & permissions',
      detail: 'Choose which pages each role can open',
      children: [
        Row(
          children: [
            Expanded(child: TextField(controller: roleName, decoration: const InputDecoration(hintText: 'New role name'))),
            const SizedBox(width: 8),
            FilledButton(
              onPressed: () {
                hub.addRole(roleName.text);
                if (roleName.text.trim().isNotEmpty) _saved('${roleName.text.trim()} role created.');
              },
              child: const Text('Add role'),
            ),
          ],
        ),
        const SizedBox(height: 12),
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: DataTable(
            columns: [
              const DataColumn(label: Text('Page')),
              for (final role in hub.roles) DataColumn(label: Text(role)),
            ],
            rows: [
              for (final page in HubModel.workspacePages)
                DataRow(
                  cells: [
                    DataCell(Text(page)),
                    for (final role in hub.roles)
                      DataCell(
                        Switch(
                          value: hub.access[role]?[page] == true,
                          onChanged: (value) => hub.setAccess(role, page, value),
                        ),
                      ),
                  ],
                ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _toggles(HubModel hub, List<List<String>> items) {
    return Column(
      children: [
        for (final item in items)
          Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: SoftCard(
              child: SwitchListTile(
                contentPadding: EdgeInsets.zero,
                title: Text(item[1], style: const TextStyle(fontWeight: FontWeight.w700)),
                subtitle: Text(item[2]),
                value: hub.org.toggles[item[0]] == true,
                onChanged: (value) {
                  hub.setToggle(item[0], value);
                  _saved('Preference updated.');
                },
              ),
            ),
          ),
      ],
    );
  }

  Widget _integrations(HubModel hub) {
    const rows = [
      ['drive', 'Google Drive', 'Store drawings and files'],
      ['teams', 'Microsoft Teams', 'Project chat and meetings'],
      ['slack', 'Slack', 'Site and office alerts'],
      ['tally', 'Tally ERP', 'Accounting and GST'],
    ];
    return Column(
      children: [
        for (final item in rows)
          Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: SoftCard(
              child: ListTile(
                contentPadding: EdgeInsets.zero,
                title: Text(item[1], style: const TextStyle(fontWeight: FontWeight.w700)),
                subtitle: Text(item[2]),
                trailing: hub.org.integrations[item[0]] == true
                    ? OutlinedButton(
                        onPressed: () {
                          hub.setIntegration(item[0], false);
                          _saved('${item[1]} disconnected.');
                        },
                        child: const Text('Disconnect'),
                      )
                    : FilledButton(
                        onPressed: () {
                          hub.setIntegration(item[0], true);
                          _saved('${item[1]} connected.');
                        },
                        child: const Text('Connect'),
                      ),
              ),
            ),
          ),
      ],
    );
  }

  Widget _preferences(HubModel hub) {
    final org = hub.org;
    return _card(
      title: 'Preferences',
      detail: 'Language, theme, and list size',
      onSave: () {
        hub.saveOrg();
        if (org.theme == 'Dark' && !hub.dark) hub.toggleDark();
        if (org.theme == 'Light' && hub.dark) hub.toggleDark();
        _saved();
      },
      children: [
        _pick('Language', org.language, const ['English', 'Hindi'], (value) => setState(() => org.language = value)),
        _pick('Theme', org.theme, const ['Light', 'Dark'], (value) => setState(() => org.theme = value)),
        _pick('Rows per page', org.pageSize, const ['10', '20', '50'], (value) => setState(() => org.pageSize = value)),
        _pick('Dashboard view', org.dashboard, const ['Project Overview', 'Financial Overview', 'Task Overview'], (value) => setState(() => org.dashboard = value)),
      ],
    );
  }

  Widget _plan(HubModel hub) {
    const plans = [
      ['Starter', 4999, 'Up to 10 projects'],
      ['Professional', 9999, 'Up to 50 projects'],
      ['Enterprise', 19999, 'Unlimited projects'],
    ];
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        SoftCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('Current plan', style: TextStyle(color: Ats.muted)),
              Text(hub.org.plan.isEmpty ? 'No plan selected' : hub.org.plan, style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w800)),
              Text(hub.org.price == 0 ? 'Choose a plan for this workspace' : '₹ ${hub.org.price} billed monthly'),
            ],
          ),
        ),
        const SizedBox(height: 10),
        for (final item in plans)
          Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: SoftCard(
              color: hub.org.plan == item[0] ? const Color(0xFFF5F8FF) : null,
              onTap: () {
                hub.setPlan(item[0] as String, item[1] as int);
                _saved('${item[0]} selected.');
              },
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(item[0] as String, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 16)),
                  Text('₹ ${item[1]} / month', style: const TextStyle(fontWeight: FontWeight.w700)),
                  Text(item[2] as String, style: const TextStyle(color: Ats.muted)),
                ],
              ),
            ),
          ),
      ],
    );
  }
}

class AccountScreen extends StatefulWidget {
  const AccountScreen({super.key});

  @override
  State<AccountScreen> createState() => _AccountScreenState();
}

class _AccountScreenState extends State<AccountScreen> {
  String tab = 'Profile';

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final session = SessionScope.maybeOf(context);
    final hub = HubScope.of(context);
    final user = session?.user;
    if (user != null && hub.account.name.isEmpty) {
      hub.account.name = '${user['first_name'] ?? ''} ${user['last_name'] ?? ''}'.trim();
      hub.account.email = '${user['email'] ?? ''}';
    }
  }

  void _saved([String text = 'Profile saved.']) {
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(text)));
  }

  @override
  Widget build(BuildContext context) {
    final hub = HubScope.of(context);
    final account = hub.account;
    final initial = account.name.isEmpty ? 'A' : account.name.characters.first;
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 28),
      children: [
        Row(
          children: [
            CircleAvatar(radius: 28, backgroundColor: const Color(0xFFDBEAFE), child: Text(initial, style: const TextStyle(fontWeight: FontWeight.w800, color: Ats.blue))),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(account.name.isEmpty ? 'My Account' : account.name, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
                  Text(account.email.isEmpty ? 'Signed in' : account.email, style: const TextStyle(color: Ats.muted)),
                ],
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        ChoiceRow(
          items: const ['Profile', 'Security', 'Notifications', 'Preferences', 'Apps', 'Activity'],
          selected: tab,
          onPick: (value) => setState(() => tab = value),
        ),
        const SizedBox(height: 14),
        if (tab == 'Profile') SoftCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Text('Profile Information', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
              const Text('Update your personal information', style: TextStyle(color: Ats.muted)),
              const SizedBox(height: 12),
              TextFormField(initialValue: account.name, decoration: const InputDecoration(labelText: 'Full name'), onChanged: (value) => account.name = value),
              const SizedBox(height: 10),
              TextFormField(initialValue: account.email, decoration: const InputDecoration(labelText: 'Email'), onChanged: (value) => account.email = value),
              const SizedBox(height: 10),
              TextFormField(initialValue: account.phone, decoration: const InputDecoration(labelText: 'Phone'), onChanged: (value) => account.phone = value),
              const SizedBox(height: 10),
              TextFormField(initialValue: account.designation, decoration: const InputDecoration(labelText: 'Designation'), onChanged: (value) => account.designation = value),
              const SizedBox(height: 12),
              FilledButton(
                onPressed: () {
                  hub.saveAccount();
                  _saved();
                },
                child: const Text('Save changes'),
              ),
            ],
          ),
        ),
        if (tab == 'Security') SoftCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Text('Security', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
              const SizedBox(height: 8),
              ListTile(
                contentPadding: EdgeInsets.zero,
                title: const Text('Change Password', style: TextStyle(fontWeight: FontWeight.w700)),
                subtitle: const Text('Use at least 8 characters with upper case, lower case, a number and a symbol.'),
                onTap: () => showDialog<void>(
                  context: context,
                  builder: (context) => AlertDialog(
                    title: const Text('Change Password'),
                    content: const Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        TextField(obscureText: true, decoration: InputDecoration(labelText: 'Current password')),
                        SizedBox(height: 8),
                        TextField(obscureText: true, decoration: InputDecoration(labelText: 'New password')),
                      ],
                    ),
                    actions: [FilledButton(onPressed: () => Navigator.pop(context), child: const Text('Update'))],
                  ),
                ),
              ),
              SwitchListTile(
                contentPadding: EdgeInsets.zero,
                title: const Text('Two-factor authentication', style: TextStyle(fontWeight: FontWeight.w700)),
                subtitle: Text(account.twoFactor ? 'A second step is required at sign-in.' : 'Two-factor authentication is turned off.'),
                value: account.twoFactor,
                onChanged: (value) {
                  setState(() => account.twoFactor = value);
                  hub.saveAccount();
                  _saved('Security updated.');
                },
              ),
              const ListTile(
                contentPadding: EdgeInsets.zero,
                title: Text('Active Sessions', style: TextStyle(fontWeight: FontWeight.w700)),
                subtitle: Text('This phone is the current session.'),
              ),
            ],
          ),
        ),
        if (tab == 'Notifications') SoftCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('Notification Preferences', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
              const Text('Workspace alerts still follow Settings → Notifications', style: TextStyle(color: Ats.muted)),
              const SizedBox(height: 8),
              TextButton(onPressed: () => hub.go('settings'), child: const Text('Open workspace notifications')),
            ],
          ),
        ),
        if (tab == 'Preferences') SoftCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Text('Preferences', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
              const SizedBox(height: 10),
              InputDecorator(
                decoration: const InputDecoration(labelText: 'Language'),
                child: DropdownButtonHideUnderline(
                  child: DropdownButton<String>(
                    isExpanded: true,
                    value: account.language,
                    items: const [DropdownMenuItem(value: 'English', child: Text('English')), DropdownMenuItem(value: 'Hindi', child: Text('Hindi'))],
                    onChanged: (value) => setState(() => account.language = value ?? account.language),
                  ),
                ),
              ),
              const SizedBox(height: 10),
              InputDecorator(
                decoration: const InputDecoration(labelText: 'Time zone'),
                child: DropdownButtonHideUnderline(
                  child: DropdownButton<String>(
                    isExpanded: true,
                    value: account.timezone,
                    items: const [
                      DropdownMenuItem(value: '(GMT+05:30) Asia/Kolkata', child: Text('(GMT+05:30) Asia/Kolkata')),
                      DropdownMenuItem(value: '(GMT+00:00) UTC', child: Text('(GMT+00:00) UTC')),
                    ],
                    onChanged: (value) => setState(() => account.timezone = value ?? account.timezone),
                  ),
                ),
              ),
              const SizedBox(height: 12),
              FilledButton(
                onPressed: () {
                  hub.saveAccount();
                  _saved('Preferences saved.');
                },
                child: const Text('Save changes'),
              ),
            ],
          ),
        ),
        if (tab == 'Apps') Column(
          children: [
            for (final item in const [
              ['google', 'Google'],
              ['microsoft', 'Microsoft'],
              ['github', 'GitHub'],
              ['linkedin', 'LinkedIn'],
              ['slack', 'Slack'],
            ])
              SoftCard(
                child: ListTile(
                  contentPadding: EdgeInsets.zero,
                  title: Text(item[1], style: const TextStyle(fontWeight: FontWeight.w700)),
                  subtitle: Text(account.links[item[0]] == true ? 'Connected' : 'Not connected'),
                  trailing: TextButton(
                    onPressed: () {
                      setState(() => account.links[item[0]] = !(account.links[item[0]] ?? false));
                      hub.saveAccount();
                      _saved(account.links[item[0]] == true ? '${item[1]} connected.' : '${item[1]} disconnected.');
                    },
                    child: Text(account.links[item[0]] == true ? 'Disconnect' : 'Connect'),
                  ),
                ),
              ),
          ],
        ),
        if (tab == 'Activity') const SoftCard(child: Padding(padding: EdgeInsets.symmetric(vertical: 24), child: Center(child: Text('No account activity yet.', style: TextStyle(color: Ats.muted))))),
        const SizedBox(height: 16),
        OutlinedButton(
          onPressed: () {
            SessionScope.maybeOf(context)?.logout();
            hub.signOut();
          },
          child: const Text('Sign Out'),
        ),
      ],
    );
  }
}

class HelpScreen extends StatefulWidget {
  const HelpScreen({super.key});

  @override
  State<HelpScreen> createState() => _HelpScreenState();
}

class _HelpScreenState extends State<HelpScreen> {
  String query = '';

  @override
  Widget build(BuildContext context) {
    final hub = HubScope.of(context);
    final rows = [
      ['Help Articles', 'Guides and documentation', 'projects', Icons.menu_book, Ats.blue],
      ['Video Tutorials', 'Step-by-step videos', 'gantt', Icons.play_circle, Ats.red],
      ['Submit a Ticket', 'We will get back to you soon', 'features', Icons.confirmation_number, Ats.orange],
      ['My Tickets', 'Track your support tickets', 'notifications', Icons.inbox, Color(0xFF7C3AED)],
      ['Contact Support', 'Chat, email or call', 'offline', Icons.support_agent, Ats.green],
      ['System Status', 'All systems operational', 'releases', Icons.health_and_safety, Ats.green],
    ].where((item) => item[0].toString().toLowerCase().contains(query.toLowerCase())).toList();
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        SearchBox(hint: 'Search help articles', onChanged: (value) => setState(() => query = value)),
        const SizedBox(height: 8),
        for (final item in rows)
          MenuRow(icon: item[3] as IconData, title: item[0] as String, subtitle: item[1] as String, color: item[4] as Color, onTap: () => hub.go(item[2] as String)),
      ],
    );
  }
}

class ReleasesScreen extends StatelessWidget {
  const ReleasesScreen({super.key});

  @override
  Widget build(BuildContext context) {
    const versions = [
      ['v2.4.0', '15 Oct 2026', 'Enhanced Project Management & Reporting', true],
      ['v2.3.0', '28 Sep 2026', 'Client Portal & Billing', false],
      ['v2.2.0', '14 Aug 2026', 'Resource Management', false],
      ['v2.1.0', '22 Jul 2026', 'Documents & Approvals', false],
      ['v2.0.0', '10 Jun 2026', 'Major Platform Update', false],
    ];
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        const SoftCard(
          color: Color(0xFFEFF6FF),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text("What's New", style: TextStyle(fontWeight: FontWeight.w800, fontSize: 18)),
            Text('Version 2.4.0'),
            Text('Released 15 Oct 2026', style: TextStyle(color: Ats.muted)),
            SizedBox(height: 6),
            Text('5 New Features   ·   8 Improvements   ·   4 Bug Fixes'),
          ]),
        ),
        const SizedBox(height: 12),
        for (final item in versions)
          Card(
            child: ListTile(
              title: Text('${item[0]}  ${item[2]}', style: const TextStyle(fontWeight: FontWeight.w700)),
              subtitle: Text(item[1] as String),
              trailing: item[3] as bool ? const Pill('Latest', Ats.green) : null,
              onTap: () => showModalBottomSheet<void>(
                context: context,
                builder: (context) => Padding(
                  padding: const EdgeInsets.all(20),
                  child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text(item[0] as String, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
                    const SizedBox(height: 8),
                    Text(item[2] as String),
                    const SizedBox(height: 8),
                    const Text('Project timeline overlays, a custom report builder, and faster Gantt charts.'),
                  ]),
                ),
              ),
            ),
          ),
      ],
    );
  }
}

class FeaturesScreen extends StatefulWidget {
  const FeaturesScreen({super.key});

  @override
  State<FeaturesScreen> createState() => _FeaturesScreenState();
}

class _FeaturesScreenState extends State<FeaturesScreen> {
  String filter = 'All';

  @override
  Widget build(BuildContext context) {
    final hub = HubScope.of(context);
    final rows = hub.ideas.where((item) => filter == 'All' || item.status == filter).toList();
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        ChoiceRow(items: const ['All', 'Planned', 'In Review', 'In Progress', 'Completed'], selected: filter, onPick: (value) => setState(() => filter = value)),
        const SizedBox(height: 8),
        if (rows.isEmpty) const Text('Feature Requests'),
        for (final item in rows)
          Card(child: ListTile(title: Text(item.title, style: const TextStyle(fontWeight: FontWeight.w700)), subtitle: Text(item.detail), trailing: Pill(item.status, item.status == 'Completed' ? Ats.green : Ats.blue))),
      ],
    );
  }
}

class NotesScreen extends StatefulWidget {
  const NotesScreen({super.key});

  @override
  State<NotesScreen> createState() => _NotesScreenState();
}

class _NotesScreenState extends State<NotesScreen> {
  String filter = 'Unread';
  String query = '';

  @override
  Widget build(BuildContext context) {
    final hub = HubScope.of(context);
    final rows = hub.notes.where((item) {
      if (filter == 'Unread' && !item.unread) return false;
      return '${item.title} ${item.body}'.toLowerCase().contains(query.toLowerCase());
    }).toList();
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        SearchBox(hint: 'Search notifications', onChanged: (value) => setState(() => query = value)),
        const SizedBox(height: 10),
        ChoiceRow(items: const ['Unread', 'All'], selected: filter, onPick: (value) => setState(() => filter = value)),
        const SizedBox(height: 8),
        if (rows.isEmpty) const Text('You are caught up.'),
        for (final item in rows)
          Card(
            color: item.unread ? const Color(0xFFEFF6FF) : null,
            child: ListTile(
              onTap: () => hub.read(item),
              title: Text(item.title, style: const TextStyle(fontWeight: FontWeight.w700)),
              subtitle: Text(item.body),
              trailing: item.unread ? const Pill('New', Ats.blue) : null,
            ),
          ),
      ],
    );
  }
}
