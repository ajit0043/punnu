import 'package:flutter/material.dart';

import 'ui.dart';

class LoginPage extends StatefulWidget {
  const LoginPage({super.key});

  @override
  State<LoginPage> createState() => _LoginPageState();
}

class _LoginPageState extends State<LoginPage> {
  final email = TextEditingController();
  final password = TextEditingController();
  late final TextEditingController apiBase;
  String? error;
  bool busy = false;

  @override
  void initState() {
    super.initState();
    apiBase = TextEditingController(text: SessionScope.read(context).apiBase);
  }

  @override
  void dispose() {
    email.dispose();
    password.dispose();
    apiBase.dispose();
    super.dispose();
  }

  Future<void> submit() async {
    setState(() {
      busy = true;
      error = null;
    });
    try {
      final session = SessionScope.read(context);
      await session.setApiBase(apiBase.text);
      await session.login(email.text, password.text);
    } catch (err) {
      if (mounted) setState(() => error = err.toString());
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(24),
          children: [
            const SizedBox(height: 24),
            const Text('Project Hub', style: TextStyle(fontSize: 40, fontWeight: FontWeight.w700, color: Color(0xFF1E2A3A))),
            const SizedBox(height: 8),
            const Text('Hiring and delivery on your phone. Same workspace as the web app.'),
            const SizedBox(height: 24),
            TextField(
              controller: email,
              keyboardType: TextInputType.emailAddress,
              decoration: const InputDecoration(labelText: 'Email'),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: password,
              obscureText: true,
              decoration: const InputDecoration(labelText: 'Password'),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: apiBase,
              decoration: const InputDecoration(
                labelText: 'API address',
                helperText: 'Android emulator: http://10.0.2.2:8000/api\nPhone on Wi-Fi: http://YOUR-COMPUTER-IP:8000/api',
                helperMaxLines: 3,
              ),
            ),
            const SizedBox(height: 12),
            ErrorText(error),
            FilledButton(
              onPressed: busy ? null : submit,
              child: Text(busy ? 'Signing in…' : 'Sign in'),
            ),
          ],
        ),
      ),
    );
  }
}
