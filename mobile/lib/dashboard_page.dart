import 'package:flutter/material.dart';

import 'format.dart';
import 'ui.dart';

class DashboardPage extends StatefulWidget {
  const DashboardPage({super.key});

  @override
  State<DashboardPage> createState() => _DashboardPageState();
}

class _DashboardPageState extends State<DashboardPage> {
  Map<String, dynamic>? data;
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
      final body = await SessionScope.read(context).request('GET', '/dashboard/');
      if (!mounted) return;
      setState(() {
        data = Map<String, dynamic>.from(body as Map);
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

  @override
  Widget build(BuildContext context) {
    final board = data;
    return RefreshIndicator(
      onRefresh: load,
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text(
            'Hello, ${personName(SessionScope.of(context).user)}',
            style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w700),
          ),
          const SizedBox(height: 6),
          const Text('Open roles, live applications, and your tasks.'),
          const SizedBox(height: 16),
          ErrorText(error),
          if (loading && board == null) const LinearProgressIndicator(),
          if (board != null) ...[
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                _Stat('Open jobs', board['jobs_open']),
                _Stat('Candidates', board['candidates']),
                _Stat('Active applications', board['applications_active']),
                _Stat('Active projects', board['projects_active']),
                _Stat('Open tasks', board['tasks_open']),
                _Stat('Yours', board['tasks_mine']),
              ],
            ),
            const SizedBox(height: 16),
            const Text('Pipeline', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w700)),
            const SizedBox(height: 8),
            ...(board['pipeline'] as Map? ?? {}).entries.map(
              (entry) => ListTile(
                contentPadding: EdgeInsets.zero,
                title: Text(labelOf(stageLabels, entry.key)),
                trailing: Text('${entry.value}', style: const TextStyle(fontWeight: FontWeight.w700)),
              ),
            ),
            const Text('Recent applications', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w700)),
            ...asMaps(board['recent_applications']).map(
              (item) => ListTile(
                contentPadding: EdgeInsets.zero,
                title: Text(item['candidate_name']?.toString() ?? ''),
                subtitle: Text(item['job_title']?.toString() ?? ''),
                trailing: StatusChip(label: labelOf(stageLabels, item['stage'])),
              ),
            ),
          ],
        ],
      ),
    );
  }
}

class _Stat extends StatelessWidget {
  const _Stat(this.label, this.value);

  final String label;
  final dynamic value;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 150,
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0xFFE3D9CC)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label, style: const TextStyle(color: Color(0xFF5C5348))),
          const SizedBox(height: 6),
          Text('${value ?? 0}', style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w700)),
        ],
      ),
    );
  }
}
