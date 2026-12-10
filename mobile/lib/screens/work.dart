import 'package:flutter/material.dart';

import '../hub.dart';
import '../ui.dart';
import 'detail.dart';

class DashboardScreen extends StatelessWidget {
  const DashboardScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final hub = HubScope.of(context);
    final hour = DateTime.now().hour;
    final hello = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
    final user = SessionScope.maybeOf(context)?.user;
    final name = '${user?['first_name'] ?? ''}'.trim();
    final projects = hub.mine('workProjects');
    final parties = hub.mine('parties');
    final tasks = hub.mine('workTasks');
    final done = projects.where((item) => '${item['status']}' == 'Completed').length;
    final active = projects.where((item) => '${item['status']}' == 'Active' || '${item['status']}' == 'In Progress').length;
    final overdue = tasks.where((item) => '${item['status']}' == 'Overdue').length;
    final greeting = name.isEmpty ? (hub.tenantName.isEmpty ? 'Account' : hub.tenantName) : name;
    return ListView(
      padding: const EdgeInsets.fromLTRB(12, 8, 12, 24),
      children: [
        Text(hello, style: const TextStyle(color: Ats.muted, fontSize: 13)),
        Text(greeting, style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w800)),
        if (hub.tenantName.isNotEmpty && name.isNotEmpty) Text(hub.tenantName, style: const TextStyle(color: Ats.muted)),
        const SizedBox(height: 12),
        GridView.count(
          crossAxisCount: 2,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          mainAxisSpacing: 8,
          crossAxisSpacing: 8,
          childAspectRatio: 1.85,
          children: [
            StatTile(label: 'Total Projects', value: '${projects.length}', color: Ats.blue),
            StatTile(label: 'Completed', value: '$done', color: Ats.green),
            StatTile(label: 'In Progress', value: '$active', color: Ats.orange),
            StatTile(label: 'Overdue tasks', value: '$overdue', color: Ats.red),
          ],
        ),
        const SizedBox(height: 14),
        const Text('Recent Projects', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 16)),
        const SizedBox(height: 8),
        SoftCard(
          padding: EdgeInsets.zero,
          child: Column(
            children: [
              if (projects.isEmpty) const Padding(padding: EdgeInsets.all(16), child: Text('No projects yet.', style: TextStyle(color: Ats.muted))),
              for (final item in projects.take(6))
                CompactRow(
                  title: '${item['name'] ?? ''}',
                  subtitle: '${item['code'] ?? ''} · ${item['client'] ?? item['location'] ?? ''}',
                  trailing: Pill('${item['status'] ?? ''}', statusColor('${item['status']}')),
                  onTap: () => hub.open('projects', item),
                ),
            ],
          ),
        ),
        const SizedBox(height: 14),
        const Text('Recent Parties', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 16)),
        const SizedBox(height: 8),
        SoftCard(
          padding: EdgeInsets.zero,
          child: Column(
            children: [
              if (parties.isEmpty) const Padding(padding: EdgeInsets.all(16), child: Text('No parties yet.', style: TextStyle(color: Ats.muted))),
              for (final item in parties.take(6))
                CompactRow(
                  title: '${item['name'] ?? ''}',
                  subtitle: '${item['type'] ?? ''} · ${item['city'] ?? item['contact'] ?? item['email'] ?? ''}',
                  trailing: Pill('${item['type'] ?? ''}', Ats.blue),
                  onTap: () => hub.open('parties', item),
                ),
            ],
          ),
        ),
        const SizedBox(height: 14),
        const Text('Recent activity', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 16)),
        if (hub.notes.isEmpty) const Padding(padding: EdgeInsets.only(top: 8), child: Text('New work will appear here.', style: TextStyle(color: Ats.muted))),
        for (final item in hub.notes.take(5))
          ListTile(
            dense: true,
            contentPadding: EdgeInsets.zero,
            title: Text(item.title, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
            subtitle: Text(item.body),
          ),
      ],
    );
  }
}

class PartiesScreen extends StatelessWidget {
  const PartiesScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final hub = HubScope.of(context);
    final rows = hub.mine('parties');
    return ListView(
      padding: const EdgeInsets.fromLTRB(12, 8, 12, 24),
      children: [
        const Text('Add a client or company first. Projects sit under a party.', style: TextStyle(color: Ats.muted, fontSize: 13)),
        const SizedBox(height: 10),
        SoftCard(
          padding: EdgeInsets.zero,
          child: Column(
            children: [
              if (rows.isEmpty) const Padding(padding: EdgeInsets.all(16), child: Text('No parties yet. Create one before adding a project.', style: TextStyle(color: Ats.muted))),
              for (final item in rows)
                CompactRow(
                  title: '${item['name'] ?? ''}',
                  subtitle: [item['contact'], item['city'], item['type']].where((part) => '$part'.trim().isNotEmpty).join(' · '),
                  trailing: Pill('${item['type'] ?? ''}', Ats.blue),
                  onTap: () => hub.open('parties', item),
                ),
            ],
          ),
        ),
      ],
    );
  }
}

Future<void> showAddPartySheet(BuildContext context, HubModel hub) async {
  final name = TextEditingController();
  final contact = TextEditingController();
  final email = TextEditingController();
  final phone = TextEditingController();
  final city = TextEditingController();
  var type = 'Client';
  final saved = await showModalBottomSheet<bool>(
    context: context,
    isScrollControlled: true,
    showDragHandle: true,
    builder: (context) {
      return Padding(
        padding: EdgeInsets.fromLTRB(16, 0, 16, MediaQuery.viewInsetsOf(context).bottom + 16),
        child: StatefulBuilder(
          builder: (context, setLocal) {
            return SingleChildScrollView(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const Text('Add Party', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
                  const SizedBox(height: 4),
                  const Text('Projects will be added under this party.', style: TextStyle(color: Ats.muted)),
                  const SizedBox(height: 12),
                  Wrap(
                    spacing: 8,
                    children: [
                      for (final item in const ['Client', 'Contractor', 'Vendor', 'Consultant'])
                        ChoiceChip(label: Text(item), selected: type == item, onSelected: (_) => setLocal(() => type = item)),
                    ],
                  ),
                  TextField(controller: name, decoration: const InputDecoration(labelText: 'Party name')),
                  TextField(controller: contact, decoration: const InputDecoration(labelText: 'Contact person')),
                  TextField(controller: email, keyboardType: TextInputType.emailAddress, decoration: const InputDecoration(labelText: 'Email')),
                  TextField(controller: phone, keyboardType: TextInputType.phone, decoration: const InputDecoration(labelText: 'Phone')),
                  TextField(controller: city, decoration: const InputDecoration(labelText: 'City')),
                  const SizedBox(height: 12),
                  FilledButton(
                    onPressed: () {
                      if (name.text.trim().isEmpty) return;
                      Navigator.pop(context, true);
                    },
                    child: const Text('Create party'),
                  ),
                ],
              ),
            );
          },
        ),
      );
    },
  );
  if (saved == true && name.text.trim().isNotEmpty) {
    hub.addParty(HubParty(name: name.text.trim(), type: type, contact: contact.text.trim(), email: email.text.trim(), phone: phone.text.trim(), city: city.text.trim()));
  }
}

class ProjectsScreen extends StatefulWidget {
  const ProjectsScreen({super.key});

  @override
  State<ProjectsScreen> createState() => _ProjectsScreenState();
}

class _ProjectsScreenState extends State<ProjectsScreen> {
  String filter = 'All';
  String query = '';

  @override
  Widget build(BuildContext context) {
    final hub = HubScope.of(context);
    final rows = hub.mine('workProjects').where((item) {
      final status = '${item['status'] ?? ''}';
      final statusOk = filter == 'All' || status == filter;
      final text = '${item['name']} ${item['code']} ${item['client']}'.toLowerCase();
      return statusOk && text.contains(query.toLowerCase());
    }).toList();
    return ListView(
      padding: const EdgeInsets.fromLTRB(12, 8, 12, 24),
      children: [
        SearchBox(hint: 'Search projects', onChanged: (value) => setState(() => query = value)),
        const SizedBox(height: 8),
        ChoiceRow(items: const ['All', 'Active', 'In Progress', 'Completed', 'On Hold', 'Planning'], selected: filter, onPick: (value) => setState(() => filter = value)),
        const SizedBox(height: 8),
        SoftCard(
          padding: EdgeInsets.zero,
          child: Column(
            children: [
              if (rows.isEmpty) const Padding(padding: EdgeInsets.all(16), child: Text('No projects match that filter.', style: TextStyle(color: Ats.muted))),
              for (final item in rows)
                CompactRow(
                  title: '${item['name'] ?? ''}',
                  subtitle: '${item['code'] ?? ''} · ${item['client'] ?? ''} · ${item['progress'] ?? 0}%',
                  trailing: Pill('${item['status'] ?? ''}', statusColor('${item['status']}')),
                  onTap: () => hub.open('projects', item),
                ),
            ],
          ),
        ),
      ],
    );
  }
}

class ProjectScreen extends StatelessWidget {
  const ProjectScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final hub = HubScope.of(context);
    final item = hub.currentProject;
    if (item == null) {
      return const Center(child: Text('No project selected'));
    }
    final tasks = hub.mine('workTasks').where((row) => '${row['projectId']}' == '${item['id']}' || '${row['project']}' == '${item['name']}').toList();
    final team = hub.mine('teamMembers').where((row) => '${row['projects']}'.contains('${item['name']}')).toList();
    final docs = hub.mine('projectDocuments').where((row) => '${row['projectId']}' == '${item['id']}' || '${row['project']}' == '${item['name']}').toList();
    final progress = item['progress'] is num ? (item['progress'] as num) / 100 : 0.0;
    return DefaultTabController(
      length: 4,
      child: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(12, 8, 12, 0),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('${item['name']}', style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
                Text('${item['code'] ?? ''} · ${item['client'] ?? ''}', style: const TextStyle(color: Ats.muted)),
                const SizedBox(height: 8),
                Row(children: [Pill('${item['status'] ?? ''}', statusColor('${item['status']}')), const SizedBox(width: 8), Text('${item['progress'] ?? 0}%')]),
                const SizedBox(height: 8),
                LinearProgressIndicator(value: progress.clamp(0, 1), color: Ats.blue, backgroundColor: const Color(0xFFE2E8F0), minHeight: 6, borderRadius: BorderRadius.circular(99)),
              ],
            ),
          ),
          const TabBar(isScrollable: true, tabs: [Tab(text: 'Overview'), Tab(text: 'Tasks'), Tab(text: 'Team'), Tab(text: 'Documents')]),
          Expanded(
            child: TabBarView(
              children: [
                ListView(
                  padding: const EdgeInsets.all(12),
                  children: [
                    SoftCard(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('Client  ${item['client'] ?? '—'}'),
                          Text('Location  ${item['location'] ?? '—'}'),
                          Text('Start  ${prettyDate('${item['start'] ?? ''}')}'),
                          Text('End  ${prettyDate('${item['end'] ?? ''}')}'),
                          const SizedBox(height: 8),
                          Text('Budget  ${rupees(item['value'])}', style: const TextStyle(fontWeight: FontWeight.w800)),
                          Text('Manager  ${item['manager'] ?? '—'}'),
                        ],
                      ),
                    ),
                    const SizedBox(height: 10),
                    Text(item['description']?.toString() ?? '', style: const TextStyle(color: Ats.muted)),
                  ],
                ),
                ListView(
                  padding: const EdgeInsets.all(12),
                  children: [
                    if (tasks.isEmpty) const Text('No tasks on this project.', style: TextStyle(color: Ats.muted)),
                    for (final row in tasks)
                      CompactRow(
                        title: recordTitle(row),
                        subtitle: '${row['assignee'] ?? ''} · ${row['milestone'] ?? ''}',
                        trailing: Pill('${row['status'] ?? ''}', statusColor('${row['status']}')),
                        onTap: () => hub.open('tasks', row),
                      ),
                  ],
                ),
                ListView(
                  padding: const EdgeInsets.all(12),
                  children: [
                    if (team.isEmpty) const Text('No team assigned yet.', style: TextStyle(color: Ats.muted)),
                    for (final row in team)
                      CompactRow(
                        title: '${row['name'] ?? ''}',
                        subtitle: '${row['role'] ?? ''} · ${row['department'] ?? ''}',
                        onTap: () => hub.open('team', row),
                      ),
                  ],
                ),
                ListView(
                  padding: const EdgeInsets.all(12),
                  children: [
                    if (docs.isEmpty) const Text('No documents yet.', style: TextStyle(color: Ats.muted)),
                    for (final row in docs)
                      CompactRow(
                        title: recordTitle(row),
                        subtitle: '${row['type'] ?? ''} · ${row['size'] ?? ''}',
                        onTap: () => hub.open('documents', row),
                      ),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class TasksScreen extends StatefulWidget {
  const TasksScreen({super.key, this.embedded = false});

  final bool embedded;

  @override
  State<TasksScreen> createState() => _TasksScreenState();
}

class _TasksScreenState extends State<TasksScreen> {
  String filter = 'All Tasks';
  String query = '';

  @override
  Widget build(BuildContext context) {
    final hub = HubScope.of(context);
    final rows = hub.mine('workTasks').where((item) {
      final status = '${item['status'] ?? ''}';
      if (filter == 'Completed' && status != 'Completed') return false;
      if (filter == 'My Tasks' && status == 'Completed') return false;
      return recordTitle(item).toLowerCase().contains(query.toLowerCase());
    }).toList();
    final body = ListView(
      padding: const EdgeInsets.fromLTRB(12, 8, 12, 24),
      children: [
        SearchBox(hint: 'Search tasks', onChanged: (value) => setState(() => query = value)),
        const SizedBox(height: 8),
        ChoiceRow(items: const ['My Tasks', 'All Tasks', 'Completed'], selected: filter, onPick: (value) => setState(() => filter = value)),
        const SizedBox(height: 8),
        SoftCard(
          padding: EdgeInsets.zero,
          child: Column(
            children: [
              if (rows.isEmpty) const Padding(padding: EdgeInsets.all(16), child: Text('No tasks in this view.', style: TextStyle(color: Ats.muted))),
              for (final item in rows)
                CompactRow(
                  title: recordTitle(item),
                  subtitle: '${item['project'] ?? ''} · ${item['assignee'] ?? ''} · ${prettyDate('${item['end'] ?? ''}')}',
                  trailing: Pill('${item['priority'] ?? item['status'] ?? ''}', statusColor('${item['status'] ?? item['priority']}')),
                  onTap: () => hub.open('tasks', item),
                ),
            ],
          ),
        ),
      ],
    );
    return body;
  }
}

class GanttScreen extends StatefulWidget {
  const GanttScreen({super.key});

  @override
  State<GanttScreen> createState() => _GanttScreenState();
}

class _GanttScreenState extends State<GanttScreen> with SingleTickerProviderStateMixin {
  late final TabController tabs;

  @override
  void initState() {
    super.initState();
    tabs = TabController(length: 2, vsync: this);
  }

  @override
  void dispose() {
    tabs.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final hub = HubScope.of(context);
    final project = hub.currentProject;
    final plan = hub.mine('planTasks').where((item) => project == null || '${item['projectId']}' == '${project['id']}').toList();
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(12, 8, 12, 0),
          child: Align(
            alignment: Alignment.centerLeft,
            child: Text(project == null ? 'No project selected' : '${project['name']}', style: const TextStyle(fontWeight: FontWeight.w800)),
          ),
        ),
        TabBar(controller: tabs, tabs: const [Tab(text: 'Planning'), Tab(text: 'Gantt')]),
        Expanded(
          child: TabBarView(
            controller: tabs,
            children: [
              ListView(
                padding: const EdgeInsets.all(12),
                children: [
                  SoftCard(
                    padding: EdgeInsets.zero,
                    child: Column(
                      children: [
                        if (plan.isEmpty) const Padding(padding: EdgeInsets.all(16), child: Text('No planned tasks yet.', style: TextStyle(color: Ats.muted))),
                        for (final item in plan)
                          CompactRow(
                            title: recordTitle(item),
                            subtitle: '${item['code'] ?? ''} · ${prettyDate('${item['start'] ?? ''}')} – ${prettyDate('${item['end'] ?? ''}')}',
                            trailing: Pill('${item['status'] ?? ''}', statusColor('${item['status']}')),
                            onTap: () => hub.open('planning', item),
                          ),
                      ],
                    ),
                  ),
                ],
              ),
              ListView(
                padding: const EdgeInsets.all(12),
                children: [
                  for (final item in plan)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 10),
                      child: GestureDetector(
                        onTap: () => hub.open('planning', item),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(recordTitle(item), style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                            const SizedBox(height: 4),
                            LayoutBuilder(
                              builder: (context, constraints) {
                                final start = DateTime.tryParse('${item['start']}') ?? DateTime(2025, 1, 1);
                                final end = DateTime.tryParse('${item['end']}') ?? start.add(const Duration(days: 14));
                                final rangeStart = DateTime(2025, 1, 1);
                                final span = 270;
                                final left = (start.difference(rangeStart).inDays / span).clamp(0.0, 0.85);
                                final width = (end.difference(start).inDays / span).clamp(0.08, 0.9);
                                return Container(
                                  height: 18,
                                  decoration: BoxDecoration(color: const Color(0xFFE2E8F0), borderRadius: BorderRadius.circular(8)),
                                  child: Stack(
                                    children: [
                                      Positioned(
                                        left: constraints.maxWidth * left,
                                        width: constraints.maxWidth * width,
                                        top: 3,
                                        bottom: 3,
                                        child: DecoratedBox(decoration: BoxDecoration(color: statusColor('${item['status']}'), borderRadius: BorderRadius.circular(8))),
                                      ),
                                    ],
                                  ),
                                );
                              },
                            ),
                          ],
                        ),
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
}

class MilestonesScreen extends StatelessWidget {
  const MilestonesScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final hub = HubScope.of(context);
    final project = hub.currentProject;
    final items = project?['milestones'] is List ? List.from(project!['milestones'] as List) : const [];
    return ListView(
      padding: const EdgeInsets.all(12),
      children: [
        Text(project == null ? 'No project selected' : '${project['name']}', style: const TextStyle(fontWeight: FontWeight.w800)),
        const SizedBox(height: 8),
        if (items.isEmpty) const Text('No milestones yet.', style: TextStyle(color: Ats.muted)),
        for (final item in items)
          ListTile(
            dense: true,
            contentPadding: EdgeInsets.zero,
            leading: Icon(item is Map && item['state'] == 'done' ? Icons.check_circle : Icons.flag_outlined, color: Ats.blue),
            title: Text(item is Map ? '${item['name'] ?? ''}' : '$item', style: const TextStyle(fontWeight: FontWeight.w700)),
            subtitle: Text(item is Map ? '${item['when'] ?? item['state'] ?? ''}' : ''),
          ),
      ],
    );
  }
}

class BoqScreen extends StatelessWidget {
  const BoqScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const RecordList(kind: 'boq', hint: 'Search BOQ items', empty: 'No BOQ items yet.');
  }
}

class PurchaseQuotesScreen extends StatelessWidget {
  const PurchaseQuotesScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const RecordList(kind: 'purchase-quotes', hint: 'Search purchase quotes', empty: 'No purchase quotes yet.');
  }
}

class SalesQuotesScreen extends StatelessWidget {
  const SalesQuotesScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const RecordList(kind: 'sales-quotes', hint: 'Search sales quotes', empty: 'No sales quotes yet.');
  }
}
