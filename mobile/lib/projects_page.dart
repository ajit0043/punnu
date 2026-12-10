import 'package:flutter/material.dart';

import 'format.dart';
import 'ui.dart';

class ProjectsPage extends StatefulWidget {
  const ProjectsPage({super.key});

  @override
  State<ProjectsPage> createState() => _ProjectsPageState();
}

class _ProjectsPageState extends State<ProjectsPage> {
  List<Map<String, dynamic>> projects = [];
  String? error;
  bool loading = true;

  @override
  void initState() {
    super.initState();
    load();
  }

  Future<void> load() async {
    setState(() => loading = true);
    try {
      final body = await SessionScope.read(context).request('GET', '/projects/');
      if (!mounted) return;
      setState(() {
        projects = asMaps(body);
        error = null;
        loading = false;
      });
    } catch (err) {
      if (!mounted) return;
      setState(() {
        error = err.toString();
        loading = false;
      });
    }
  }

  Future<void> createProject() async {
    final name = TextEditingController();
    final code = TextEditingController();
    final description = TextEditingController();
    var status = 'planning';
    String? formError;
    var saving = false;
    final saved = await showDialog<bool>(
      context: context,
      builder: (dialogContext) {
        return StatefulBuilder(
          builder: (context, setLocal) {
            return AlertDialog(
              title: const Text('New project'),
              content: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    ErrorText(formError),
                    TextField(controller: name, decoration: const InputDecoration(labelText: 'Name')),
                    const SizedBox(height: 8),
                    TextField(controller: code, decoration: const InputDecoration(labelText: 'Code')),
                    const SizedBox(height: 8),
                    DropdownButtonFormField<String>(
                      value: status,
                      decoration: const InputDecoration(labelText: 'Status'),
                      items: projectStatusLabels.entries
                          .map((entry) => DropdownMenuItem(value: entry.key, child: Text(entry.value)))
                          .toList(),
                      onChanged: (value) => setLocal(() => status = value ?? 'planning'),
                    ),
                    const SizedBox(height: 8),
                    TextField(controller: description, decoration: const InputDecoration(labelText: 'Description')),
                  ],
                ),
              ),
              actions: [
                TextButton(onPressed: saving ? null : () => Navigator.pop(dialogContext, false), child: const Text('Cancel')),
                FilledButton(
                  onPressed: saving
                      ? null
                      : () async {
                          setLocal(() => saving = true);
                          try {
                            await SessionScope.read(context).request(
                              'POST',
                              '/projects/',
                              body: {
                                'name': name.text.trim(),
                                'code': code.text.trim(),
                                'status': status,
                                'description': description.text.trim(),
                              },
                            );
                            if (dialogContext.mounted) Navigator.pop(dialogContext, true);
                          } catch (err) {
                            setLocal(() {
                              saving = false;
                              formError = err.toString();
                            });
                          }
                        },
                  child: const Text('Save'),
                ),
              ],
            );
          },
        );
      },
    );
    name.dispose();
    code.dispose();
    description.dispose();
    if (saved == true) await load();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: RefreshIndicator(
        onRefresh: load,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            const Text('Projects', style: TextStyle(fontSize: 28, fontWeight: FontWeight.w700)),
            const SizedBox(height: 8),
            ErrorText(error),
            if (loading) const LinearProgressIndicator(),
            if (!loading && projects.isEmpty) const Text('No projects yet.'),
            ...projects.map((project) {
              final total = project['task_count'] ?? 0;
              final done = project['done_count'] ?? 0;
              return Card(
                child: ListTile(
                  title: Text(project['name']?.toString() ?? ''),
                  subtitle: Text('${project['code']} · $done of $total tasks'),
                  trailing: StatusChip(label: labelOf(projectStatusLabels, project['status'])),
                  onTap: () async {
                    await Navigator.push(
                      context,
                      MaterialPageRoute(builder: (_) => ProjectDetailPage(projectId: project['id'])),
                    );
                    await load();
                  },
                ),
              );
            }),
          ],
        ),
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: createProject,
        icon: const Icon(Icons.add),
        label: const Text('Project'),
      ),
    );
  }
}

class ProjectDetailPage extends StatefulWidget {
  const ProjectDetailPage({super.key, required this.projectId});

  final dynamic projectId;

  @override
  State<ProjectDetailPage> createState() => _ProjectDetailPageState();
}

class _ProjectDetailPageState extends State<ProjectDetailPage> {
  Map<String, dynamic>? project;
  String? error;
  bool loading = true;

  @override
  void initState() {
    super.initState();
    load();
  }

  Future<void> load() async {
    setState(() => loading = true);
    try {
      final body = await SessionScope.read(context).request('GET', '/projects/${widget.projectId}/');
      if (!mounted) return;
      setState(() {
        project = Map<String, dynamic>.from(body as Map);
        error = null;
        loading = false;
      });
    } catch (err) {
      if (!mounted) return;
      setState(() {
        error = err.toString();
        loading = false;
      });
    }
  }

  Future<void> addTask() async {
    final title = TextEditingController();
    var status = 'todo';
    var priority = 'medium';
    String? formError;
    var saving = false;
    final saved = await showDialog<bool>(
      context: context,
      builder: (dialogContext) {
        return StatefulBuilder(
          builder: (context, setLocal) {
            return AlertDialog(
              title: const Text('New task'),
              content: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  ErrorText(formError),
                  TextField(controller: title, decoration: const InputDecoration(labelText: 'Title')),
                  const SizedBox(height: 8),
                  DropdownButtonFormField<String>(
                    value: status,
                    decoration: const InputDecoration(labelText: 'Status'),
                    items: taskStatusLabels.entries
                        .map((entry) => DropdownMenuItem(value: entry.key, child: Text(entry.value)))
                        .toList(),
                    onChanged: (value) => setLocal(() => status = value ?? 'todo'),
                  ),
                  const SizedBox(height: 8),
                  DropdownButtonFormField<String>(
                    value: priority,
                    decoration: const InputDecoration(labelText: 'Priority'),
                    items: priorityLabels.entries
                        .map((entry) => DropdownMenuItem(value: entry.key, child: Text(entry.value)))
                        .toList(),
                    onChanged: (value) => setLocal(() => priority = value ?? 'medium'),
                  ),
                ],
              ),
              actions: [
                TextButton(onPressed: saving ? null : () => Navigator.pop(dialogContext, false), child: const Text('Cancel')),
                FilledButton(
                  onPressed: saving
                      ? null
                      : () async {
                          setLocal(() => saving = true);
                          try {
                            await SessionScope.read(context).request(
                              'POST',
                              '/tasks/',
                              body: {
                                'project': widget.projectId,
                                'title': title.text.trim(),
                                'status': status,
                                'priority': priority,
                              },
                            );
                            if (dialogContext.mounted) Navigator.pop(dialogContext, true);
                          } catch (err) {
                            setLocal(() {
                              saving = false;
                              formError = err.toString();
                            });
                          }
                        },
                  child: const Text('Save'),
                ),
              ],
            );
          },
        );
      },
    );
    title.dispose();
    if (saved == true) await load();
  }

  Future<void> moveTask(Map<String, dynamic> task, String status) async {
    try {
      await SessionScope.read(context).request('PATCH', '/tasks/${task['id']}/', body: {'status': status});
      await load();
    } catch (err) {
      if (!mounted) return;
      setState(() => error = err.toString());
    }
  }

  @override
  Widget build(BuildContext context) {
    final current = project;
    final tasks = asMaps(current?['tasks']);
    return Scaffold(
      appBar: AppBar(title: Text(current?['code']?.toString() ?? 'Project')),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: addTask,
        icon: const Icon(Icons.add),
        label: const Text('Task'),
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          if (loading) const LinearProgressIndicator(),
          ErrorText(error),
          if (current != null) ...[
            Text(current['name']?.toString() ?? '', style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w700)),
            const SizedBox(height: 6),
            Text(current['description']?.toString() ?? ''),
            const SizedBox(height: 8),
            StatusChip(label: labelOf(projectStatusLabels, current['status'])),
            const SizedBox(height: 16),
            const Text('Tasks', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w700)),
            if (tasks.isEmpty) const Padding(padding: EdgeInsets.only(top: 8), child: Text('No tasks yet.')),
            ...tasks.map(
              (task) => Card(
                child: Padding(
                  padding: const EdgeInsets.all(12),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(task['title']?.toString() ?? '', style: const TextStyle(fontWeight: FontWeight.w700)),
                      Text('${task['assignee_name'] ?? 'Unassigned'} · due ${prettyDate(task['due_date'])}'),
                      const SizedBox(height: 8),
                      DropdownButtonFormField<String>(
                        value: task['status']?.toString() ?? 'todo',
                        decoration: const InputDecoration(labelText: 'Status'),
                        items: taskStatusLabels.entries
                            .map((entry) => DropdownMenuItem(value: entry.key, child: Text(entry.value)))
                            .toList(),
                        onChanged: (value) {
                          if (value != null) moveTask(task, value);
                        },
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }
}
