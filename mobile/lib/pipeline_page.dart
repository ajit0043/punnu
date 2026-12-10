import 'package:flutter/material.dart';

import 'format.dart';
import 'ui.dart';

class PipelinePage extends StatefulWidget {
  const PipelinePage({super.key});

  @override
  State<PipelinePage> createState() => _PipelinePageState();
}

class _PipelinePageState extends State<PipelinePage> {
  List<Map<String, dynamic>> applications = [];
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
      final body = await SessionScope.read(context).request('GET', '/applications/');
      if (!mounted) return;
      setState(() {
        applications = asMaps(body);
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

  Future<void> move(Map<String, dynamic> application, String stage) async {
    final previous = applications.map((item) => Map<String, dynamic>.from(item)).toList();
    setState(() {
      applications = applications
          .map((item) => item['id'] == application['id'] ? {...item, 'stage': stage} : item)
          .toList();
    });
    try {
      await SessionScope.read(context).request('PATCH', '/applications/${application['id']}/', body: {'stage': stage});
    } catch (err) {
      if (!mounted) return;
      setState(() {
        applications = previous;
        error = err.toString();
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Pipeline')),
      body: RefreshIndicator(
        onRefresh: load,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            ErrorText(error),
            if (loading) const LinearProgressIndicator(),
            if (!loading && applications.isEmpty) const Text('Nobody is in the pipeline yet.'),
            ...applications.map(
              (item) => Card(
                child: Padding(
                  padding: const EdgeInsets.all(12),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(item['candidate_name']?.toString() ?? '', style: const TextStyle(fontWeight: FontWeight.w700)),
                      Text(item['job_title']?.toString() ?? ''),
                      const SizedBox(height: 8),
                      DropdownButtonFormField<String>(
                        value: item['stage']?.toString() ?? 'applied',
                        decoration: const InputDecoration(labelText: 'Stage'),
                        items: stageLabels.entries
                            .map((entry) => DropdownMenuItem(value: entry.key, child: Text(entry.value)))
                            .toList(),
                        onChanged: (value) {
                          if (value != null) move(item, value);
                        },
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
