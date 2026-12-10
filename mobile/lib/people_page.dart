import 'package:flutter/material.dart';

import 'format.dart';
import 'ui.dart';

class PeoplePage extends StatefulWidget {
  const PeoplePage({super.key});

  @override
  State<PeoplePage> createState() => _PeoplePageState();
}

class _PeoplePageState extends State<PeoplePage> {
  List<Map<String, dynamic>> people = [];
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
      final body = await SessionScope.read(context).request('GET', '/candidates/');
      if (!mounted) return;
      setState(() {
        people = asMaps(body);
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

  Future<void> createPerson() async {
    final first = TextEditingController();
    final last = TextEditingController();
    final email = TextEditingController();
    final skills = TextEditingController();
    var source = 'linkedin';
    String? formError;
    var saving = false;

    final saved = await showDialog<bool>(
      context: context,
      builder: (dialogContext) {
        return StatefulBuilder(
          builder: (context, setLocal) {
            return AlertDialog(
              title: const Text('New candidate'),
              content: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    ErrorText(formError),
                    TextField(controller: first, decoration: const InputDecoration(labelText: 'First name')),
                    const SizedBox(height: 8),
                    TextField(controller: last, decoration: const InputDecoration(labelText: 'Last name')),
                    const SizedBox(height: 8),
                    TextField(controller: email, decoration: const InputDecoration(labelText: 'Email')),
                    const SizedBox(height: 8),
                    TextField(controller: skills, decoration: const InputDecoration(labelText: 'Skills')),
                    const SizedBox(height: 8),
                    DropdownButtonFormField<String>(
                      value: source,
                      decoration: const InputDecoration(labelText: 'Source'),
                      items: sourceLabels.entries
                          .map((entry) => DropdownMenuItem(value: entry.key, child: Text(entry.value)))
                          .toList(),
                      onChanged: (value) => setLocal(() => source = value ?? 'linkedin'),
                    ),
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
                              '/candidates/',
                              body: {
                                'first_name': first.text.trim(),
                                'last_name': last.text.trim(),
                                'email': email.text.trim(),
                                'skills': skills.text.trim(),
                                'source': source,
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
    first.dispose();
    last.dispose();
    email.dispose();
    skills.dispose();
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
            const Text('Candidates', style: TextStyle(fontSize: 28, fontWeight: FontWeight.w700)),
            const SizedBox(height: 8),
            ErrorText(error),
            if (loading) const LinearProgressIndicator(),
            if (!loading && people.isEmpty) const Text('No candidates yet.'),
            ...people.map(
              (person) => Card(
                child: ListTile(
                  title: Text(person['full_name']?.toString() ?? personName(person)),
                  subtitle: Text('${person['email'] ?? ''}\n${person['skills'] ?? ''}'),
                  isThreeLine: true,
                  trailing: StatusChip(label: labelOf(sourceLabels, person['source'])),
                ),
              ),
            ),
          ],
        ),
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: createPerson,
        icon: const Icon(Icons.person_add_alt),
        label: const Text('Candidate'),
      ),
    );
  }
}
