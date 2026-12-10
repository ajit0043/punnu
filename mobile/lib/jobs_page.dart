import 'package:flutter/material.dart';

import 'format.dart';
import 'pipeline_page.dart';
import 'ui.dart';

class JobsPage extends StatefulWidget {
  const JobsPage({super.key});

  @override
  State<JobsPage> createState() => _JobsPageState();
}

class _JobsPageState extends State<JobsPage> {
  List<Map<String, dynamic>> jobs = [];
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
      final body = await SessionScope.read(context).request('GET', '/jobs/');
      if (!mounted) return;
      setState(() {
        jobs = asMaps(body);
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

  Future<void> createJob() async {
    final title = TextEditingController();
    final department = TextEditingController(text: 'Engineering');
    final location = TextEditingController(text: 'Remote');
    final description = TextEditingController();
    var status = 'open';
    String? formError;
    var saving = false;

    final saved = await showDialog<bool>(
      context: context,
      builder: (dialogContext) {
        return StatefulBuilder(
          builder: (context, setLocal) {
            return AlertDialog(
              title: const Text('New job'),
              content: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    ErrorText(formError),
                    TextField(controller: title, decoration: const InputDecoration(labelText: 'Title')),
                    const SizedBox(height: 8),
                    TextField(controller: department, decoration: const InputDecoration(labelText: 'Department')),
                    const SizedBox(height: 8),
                    TextField(controller: location, decoration: const InputDecoration(labelText: 'Location')),
                    const SizedBox(height: 8),
                    DropdownButtonFormField<String>(
                      value: status,
                      decoration: const InputDecoration(labelText: 'Status'),
                      items: jobStatusLabels.entries
                          .map((entry) => DropdownMenuItem(value: entry.key, child: Text(entry.value)))
                          .toList(),
                      onChanged: (value) => setLocal(() => status = value ?? 'open'),
                    ),
                    const SizedBox(height: 8),
                    TextField(controller: description, minLines: 2, maxLines: 4, decoration: const InputDecoration(labelText: 'Description')),
                  ],
                ),
              ),
              actions: [
                TextButton(onPressed: saving ? null : () => Navigator.pop(dialogContext, false), child: const Text('Cancel')),
                FilledButton(
                  onPressed: saving
                      ? null
                      : () async {
                          if (title.text.trim().isEmpty || description.text.trim().isEmpty) {
                            setLocal(() => formError = 'Title and description are required.');
                            return;
                          }
                          setLocal(() {
                            saving = true;
                            formError = null;
                          });
                          try {
                            await SessionScope.read(context).request(
                              'POST',
                              '/jobs/',
                              body: {
                                'title': title.text.trim(),
                                'department': department.text.trim(),
                                'location': location.text.trim(),
                                'employment_type': 'full_time',
                                'description': description.text.trim(),
                                'status': status,
                                'openings': 1,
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
    department.dispose();
    location.dispose();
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
            Row(
              children: [
                const Expanded(child: Text('Jobs', style: TextStyle(fontSize: 28, fontWeight: FontWeight.w700))),
                TextButton(
                  onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const PipelinePage())),
                  child: const Text('Pipeline'),
                ),
              ],
            ),
            ErrorText(error),
            if (loading) const LinearProgressIndicator(),
            if (!loading && jobs.isEmpty) const Text('No jobs yet.'),
            ...jobs.map(
              (job) => Card(
                child: ListTile(
                  title: Text(job['title']?.toString() ?? ''),
                  subtitle: Text('${job['department'] ?? ''} · ${job['location'] ?? ''}'),
                  trailing: StatusChip(label: labelOf(jobStatusLabels, job['status'])),
                ),
              ),
            ),
          ],
        ),
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: createJob,
        icon: const Icon(Icons.add),
        label: const Text('Job'),
      ),
    );
  }
}
