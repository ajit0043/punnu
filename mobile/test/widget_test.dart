import 'package:ats_pmp/screens/auth.dart';
import 'package:ats_pmp/hub.dart';
import 'package:ats_pmp/screens/detail.dart';
import 'package:ats_pmp/screens/lists.dart';
import 'package:ats_pmp/screens/more.dart';
import 'package:ats_pmp/screens/work.dart';
import 'package:ats_pmp/session.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

HubModel seededHub() {
  final hub = HubModel()..signedIn = true;
  hub.tenantId = 't1';
  hub.state = {
    'workspaceTenantId': 't1',
    'tenants': [
      {'id': 't1', 'name': 'Tejas Techofy'},
    ],
    'parties': [
      {'id': 'pty-1', 'ownerId': 't1', 'name': 'Horizon Residences', 'type': 'Client', 'contact': 'Ananya', 'city': 'Pune'},
    ],
    'workProjects': [
      {
        'id': 'prj-1',
        'ownerId': 't1',
        'name': 'Horizon Tower A',
        'code': 'PRJ-TT01',
        'client': 'Horizon Residences',
        'status': 'Active',
        'progress': 62,
        'value': 42000000,
        'start': '2025-02-01',
        'end': '2025-09-15',
        'location': 'Pune',
        'manager': 'Kiran Joshi',
        'milestones': [
          {'name': 'Foundation', 'when': 'Mar 2025', 'state': 'done'},
        ],
      },
    ],
    'workTasks': [
      {'id': 'wt-1', 'ownerId': 't1', 'name': 'Pour raft slab', 'status': 'Completed', 'priority': 'High', 'project': 'Horizon Tower A', 'projectId': 'prj-1', 'assignee': 'Rohit Kale', 'end': '2025-03-18'},
    ],
    'planTasks': [
      {'id': 'pt-1', 'ownerId': 't1', 'projectId': 'prj-1', 'name': 'Site establishment', 'code': '1', 'status': 'Completed', 'start': '2025-02-03', 'end': '2025-02-20'},
    ],
    'boqItems': [
      {'id': 'boq-1', 'ownerId': 't1', 'name': 'M30 concrete', 'code': 'CIV-110', 'status': 'In Progress', 'project': 'Horizon Tower A'},
    ],
    'labourWorkers': [
      {'id': 'wk-1', 'ownerId': 't1', 'name': 'Ganesh Pawar', 'type': 'Mason', 'project': 'Horizon Tower A', 'status': 'Paid', 'amount': 19800},
    ],
    'vendorInvoices': [
      {'id': 'vin-1', 'ownerId': 't1', 'vendor': 'Nashik Aggregates Co', 'code': 'VIN-TT-09', 'status': 'Paid', 'project': 'Horizon Tower A', 'amount': 100, 'balance': 0},
    ],
    'teamMembers': [
      {'id': 'emp-1', 'ownerId': 't1', 'name': 'Kiran Joshi', 'role': 'Project Manager', 'department': 'Projects', 'status': 'Active'},
    ],
    'projectDocuments': [
      {'id': 'doc-1', 'ownerId': 't1', 'name': 'GA drawings.pdf', 'type': 'Drawing', 'status': 'Approved'},
    ],
    'clientInvoices': [
      {'id': 'inv-1', 'ownerId': 't1', 'code': 'INV-TT-101', 'client': 'Horizon Residences', 'status': 'Paid', 'received': 1000},
    ],
  };
  return hub;
}

void main() {
  test('api base drops a trailing slash', () {
    expect(normalizeBase('http://localhost:8000/api/'), 'http://localhost:8000/api');
    expect(normalizeBase('http://localhost:8000/api'), 'http://localhost:8000/api');
  });

  testWidgets('each phone screen builds', (tester) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final empty = HubModel()..signedIn = true;
    Future<void> show(Widget screen, [HubModel? model]) async {
      await tester.pumpWidget(HubScope(
        model: model ?? empty,
        child: MaterialApp(home: Scaffold(body: screen)),
      ));
      await tester.pump();
    }

    await show(const DashboardScreen());
    expect(find.text('Recent Projects'), findsOneWidget);
    await show(const PartiesScreen());
    expect(find.text('No parties yet. Create one before adding a project.'), findsOneWidget);
    await show(const ProjectsScreen());
    expect(find.text('No projects match that filter.'), findsOneWidget);
    await show(const ProjectScreen());
    expect(find.text('No project selected'), findsOneWidget);
    await show(const BoqScreen());
    expect(find.text('No BOQ items yet.'), findsOneWidget);
    await show(const OfflineScreen());
    expect(find.text("You're offline"), findsOneWidget);
    await show(const TasksScreen());
    expect(find.text('No tasks in this view.'), findsOneWidget);
    await show(const GanttScreen());
    expect(find.text('No project selected'), findsOneWidget);
    await show(const MilestonesScreen());
    expect(find.text('No project selected'), findsOneWidget);
    await show(const LabourScreen());
    expect(find.text('Total Labour'), findsOneWidget);
    await show(const VendorsScreen());
    expect(find.text('Pending'), findsOneWidget);
    await show(const TeamScreen());
    expect(find.text('Members'), findsOneWidget);
    await show(const DocumentsScreen());
    expect(find.byType(TextField), findsWidgets);
    await show(const ReportsScreen());
    expect(find.text('Reports'), findsOneWidget);
    await show(const SettingsScreen());
    expect(find.text('Organization'), findsWidgets);
    await show(const AccountScreen());
    expect(find.text('Profile'), findsWidgets);
    expect(find.text('Security'), findsOneWidget);
    await show(const HelpScreen());
    expect(find.text('Submit a Ticket'), findsOneWidget);
    await show(const ReleasesScreen());
    expect(find.textContaining('2.4.0'), findsWidgets);
    await show(const FeaturesScreen());
    expect(find.text('Feature Requests'), findsOneWidget);
    await show(const NotesScreen());
    expect(find.text('You are caught up.'), findsOneWidget);
  });

  testWidgets('lists open full details from live hub rows', (tester) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final hub = seededHub();
    await tester.pumpWidget(HubScope(
      model: hub,
      child: MaterialApp(home: Scaffold(body: const ProjectsScreen())),
    ));
    await tester.pump();
    expect(find.text('Horizon Tower A'), findsOneWidget);
    await tester.tap(find.text('Horizon Tower A'));
    await tester.pump();
    expect(hub.page, 'project');

    hub.open('tasks', hub.records('tasks').first);
    await tester.pumpWidget(HubScope(
      model: hub,
      child: const MaterialApp(home: Scaffold(body: RecordScreen())),
    ));
    await tester.pump();
    expect(find.text('Pour raft slab'), findsWidgets);
    expect(find.text('Assignee'), findsOneWidget);
  });
}
