import 'package:flutter/material.dart';

import '../hub.dart';

class RecordScreen extends StatelessWidget {
  const RecordScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final hub = HubScope.of(context);
    final item = hub.find(hub.recordKind, hub.recordId);
    if (item == null) {
      return const Center(child: Text('Record not found.'));
    }
    final status = '${item['status'] ?? ''}';
    return ListView(
      padding: const EdgeInsets.fromLTRB(12, 8, 12, 24),
      children: [
        Text(recordTitle(item), style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
        const SizedBox(height: 4),
        Wrap(
          spacing: 8,
          runSpacing: 6,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            if (status.isNotEmpty) Pill(status, statusColor(status)),
            Text(recordSubtitle(item), style: const TextStyle(color: Ats.muted, fontSize: 13)),
          ],
        ),
        const SizedBox(height: 12),
        SoftCard(
          padding: const EdgeInsets.fromLTRB(12, 8, 12, 12),
          child: Column(
            children: [
              for (final fact in recordFacts(item))
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 6),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      SizedBox(width: 120, child: Text(fact.key, style: const TextStyle(color: Ats.muted, fontSize: 13))),
                      Expanded(child: Text(fact.value, style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 13))),
                    ],
                  ),
                ),
            ],
          ),
        ),
      ],
    );
  }
}

class RecordList extends StatelessWidget {
  const RecordList({
    super.key,
    required this.kind,
    required this.hint,
    this.titleField = 'name',
    this.empty = 'Nothing here yet.',
  });

  final String kind;
  final String hint;
  final String titleField;
  final String empty;

  @override
  Widget build(BuildContext context) {
    return _RecordListBody(kind: kind, hint: hint, titleField: titleField, empty: empty);
  }
}

class _RecordListBody extends StatefulWidget {
  const _RecordListBody({required this.kind, required this.hint, required this.titleField, required this.empty});

  final String kind;
  final String hint;
  final String titleField;
  final String empty;

  @override
  State<_RecordListBody> createState() => _RecordListBodyState();
}

class _RecordListBodyState extends State<_RecordListBody> {
  String query = '';

  @override
  Widget build(BuildContext context) {
    final hub = HubScope.of(context);
    final rows = hub.records(widget.kind).where((item) {
      return recordTitle(item).toLowerCase().contains(query.toLowerCase()) || recordSubtitle(item).toLowerCase().contains(query.toLowerCase());
    }).toList();
    return ListView(
      padding: const EdgeInsets.fromLTRB(12, 8, 12, 24),
      children: [
        SearchBox(hint: widget.hint, onChanged: (value) => setState(() => query = value)),
        const SizedBox(height: 8),
        SoftCard(
          padding: EdgeInsets.zero,
          child: Column(
            children: [
              if (rows.isEmpty) Padding(padding: const EdgeInsets.all(16), child: Text(widget.empty, style: const TextStyle(color: Ats.muted))),
              for (final item in rows)
                CompactRow(
                  title: recordTitle(item),
                  subtitle: recordSubtitle(item),
                  trailing: '${item['status'] ?? ''}'.isEmpty ? null : Pill('${item['status']}', statusColor('${item['status']}')),
                  onTap: () => hub.open(widget.kind, item),
                ),
            ],
          ),
        ),
      ],
    );
  }
}
