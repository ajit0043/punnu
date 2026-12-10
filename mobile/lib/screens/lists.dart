import 'package:flutter/material.dart';

import '../hub.dart';
import 'detail.dart';

class LabourScreen extends StatelessWidget {
  const LabourScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final hub = HubScope.of(context);
    final people = hub.mine('labourWorkers');
    final total = people.fold<num>(0, (sum, item) => sum + (item['amount'] is num ? item['amount'] as num : 0));
    return ListView(
      padding: const EdgeInsets.fromLTRB(12, 8, 12, 24),
      children: [
        Row(children: [
          Expanded(child: StatTile(label: 'Total Labour', value: '${people.length}', color: Ats.blue)),
          const SizedBox(width: 8),
          Expanded(child: StatTile(label: 'Wages', value: rupees(total), color: Ats.green)),
        ]),
        const SizedBox(height: 10),
        SoftCard(
          padding: EdgeInsets.zero,
          child: Column(
            children: [
              if (people.isEmpty) const Padding(padding: EdgeInsets.all(16), child: Text('No labour records yet.', style: TextStyle(color: Ats.muted))),
              for (final item in people)
                CompactRow(
                  title: '${item['name'] ?? ''}',
                  subtitle: '${item['type'] ?? ''} · ${item['project'] ?? ''}',
                  trailing: Pill('${item['status'] ?? ''}', statusColor('${item['status']}')),
                  onTap: () => hub.open('labour', item),
                ),
            ],
          ),
        ),
      ],
    );
  }
}

class VendorsScreen extends StatelessWidget {
  const VendorsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final hub = HubScope.of(context);
    final invoices = hub.mine('vendorInvoices');
    final pending = invoices.where((item) => '${item['status']}' != 'Paid').fold<num>(0, (sum, item) => sum + (item['balance'] is num ? item['balance'] as num : 0));
    final paid = invoices.where((item) => '${item['status']}' == 'Paid').fold<num>(0, (sum, item) => sum + (item['amount'] is num ? item['amount'] as num : 0));
    return ListView(
      padding: const EdgeInsets.fromLTRB(12, 8, 12, 24),
      children: [
        Row(children: [
          Expanded(child: StatTile(label: 'Pending', value: rupees(pending), color: Ats.orange)),
          const SizedBox(width: 8),
          Expanded(child: StatTile(label: 'Paid', value: rupees(paid), color: Ats.green)),
        ]),
        const SizedBox(height: 10),
        SoftCard(
          padding: EdgeInsets.zero,
          child: Column(
            children: [
              if (invoices.isEmpty) const Padding(padding: EdgeInsets.all(16), child: Text('No vendor invoices yet.', style: TextStyle(color: Ats.muted))),
              for (final item in invoices)
                CompactRow(
                  title: '${item['vendor'] ?? item['name'] ?? item['code']}',
                  subtitle: '${item['code'] ?? ''} · ${item['project'] ?? ''}',
                  trailing: Pill('${item['status'] ?? ''}', statusColor('${item['status']}')),
                  onTap: () => hub.open('vendors', item),
                ),
            ],
          ),
        ),
      ],
    );
  }
}

class TeamScreen extends StatelessWidget {
  const TeamScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final hub = HubScope.of(context);
    final people = hub.mine('teamMembers');
    return ListView(
      padding: const EdgeInsets.fromLTRB(12, 8, 12, 24),
      children: [
        Row(children: [
          Expanded(child: StatTile(label: 'Members', value: '${people.length}', color: Ats.blue)),
          const SizedBox(width: 8),
          Expanded(child: StatTile(label: 'On Project', value: '${people.where((item) => (item['projects'] is List ? (item['projects'] as List).isNotEmpty : '${item['projectLabel'] ?? ''}'.isNotEmpty)).length}', color: Ats.orange)),
        ]),
        const SizedBox(height: 10),
        SoftCard(
          padding: EdgeInsets.zero,
          child: Column(
            children: [
              if (people.isEmpty) const Padding(padding: EdgeInsets.all(16), child: Text('No team members yet.', style: TextStyle(color: Ats.muted))),
              for (final item in people)
                CompactRow(
                  title: '${item['name'] ?? ''}',
                  subtitle: '${item['role'] ?? ''} · ${item['department'] ?? ''}',
                  trailing: Pill('${item['status'] ?? ''}', statusColor('${item['status']}')),
                  onTap: () => hub.open('team', item),
                ),
            ],
          ),
        ),
      ],
    );
  }
}

class DocumentsScreen extends StatelessWidget {
  const DocumentsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const RecordList(kind: 'documents', hint: 'Search documents', empty: 'No documents yet.');
  }
}

class BillingScreen extends StatelessWidget {
  const BillingScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const RecordList(kind: 'billing', hint: 'Search invoices', empty: 'No invoices yet.');
  }
}

class PaymentsScreen extends StatelessWidget {
  const PaymentsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const RecordList(kind: 'payments', hint: 'Search receipts', empty: 'No payments yet.');
  }
}

class ContractsScreen extends StatelessWidget {
  const ContractsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const RecordList(kind: 'contracts', hint: 'Search contracts', empty: 'No contracts yet.');
  }
}

class ExpensesScreen extends StatelessWidget {
  const ExpensesScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const RecordList(kind: 'expenses', hint: 'Search expenses', empty: 'No expenses yet.');
  }
}

class ReportsScreen extends StatelessWidget {
  const ReportsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final hub = HubScope.of(context);
    final invoices = hub.mine('clientInvoices');
    final expenses = hub.mine('workExpenses');
    final revenue = invoices.fold<num>(0, (sum, item) => sum + (item['received'] is num ? item['received'] as num : 0));
    final spend = expenses.fold<num>(0, (sum, item) => sum + (item['total'] is num ? item['total'] as num : item['amount'] is num ? item['amount'] as num : 0));
    final projects = hub.mine('workProjects');
    final done = projects.isEmpty ? 0 : (projects.fold<num>(0, (sum, item) => sum + (item['progress'] is num ? item['progress'] as num : 0)) / projects.length).round();
    return ListView(
      padding: const EdgeInsets.fromLTRB(12, 8, 12, 24),
      children: [
        const Text('Reports', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
        const SizedBox(height: 10),
        GridView.count(
          crossAxisCount: 2,
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          mainAxisSpacing: 8,
          crossAxisSpacing: 8,
          childAspectRatio: 1.6,
          children: [
            StatTile(label: 'Revenue', value: rupees(revenue), color: Ats.blue),
            StatTile(label: 'Expenses', value: rupees(spend), color: Ats.red),
            StatTile(label: 'Net', value: rupees(revenue - spend), color: Ats.green),
            StatTile(label: 'Completion', value: '$done%', color: Ats.orange),
          ],
        ),
      ],
    );
  }
}
