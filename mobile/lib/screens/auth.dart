import 'package:flutter/material.dart';

import '../hub.dart';
import '../session.dart';
import '../ui.dart';

class SplashScreen extends StatefulWidget {
  const SplashScreen({super.key, required this.onDone});

  final VoidCallback onDone;

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen> {
  @override
  void initState() {
    super.initState();
    Future<void>.delayed(const Duration(milliseconds: 1400), () {
      if (mounted) widget.onDone();
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Ats.navy,
      body: Stack(
        fit: StackFit.expand,
        children: [
          const DecoratedBox(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                colors: [Color(0xFF16325C), Color(0xFF0C1B33), Color(0xFF07111F)],
              ),
            ),
          ),
          Align(
            alignment: Alignment.bottomCenter,
            child: Container(
              height: 280,
              decoration: const BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [Color(0x002563EB), Color(0xFF1D4ED8)],
                ),
              ),
              child: const Align(
                alignment: Alignment.bottomCenter,
                child: Padding(
                  padding: EdgeInsets.only(bottom: 36),
                  child: Text('Plan  ·  Track  ·  Build  ·  Grow', style: TextStyle(color: Colors.white70, letterSpacing: 0.4)),
                ),
              ),
            ),
          ),
          Center(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: const [
                LogoMark(size: 88, onDark: true),
                SizedBox(height: 18),
                Text('Project Hub', style: TextStyle(color: Colors.white, fontSize: 36, fontWeight: FontWeight.w800)),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final email = TextEditingController();
  final password = TextEditingController();
  late final TextEditingController apiBase;
  bool busy = false;
  String? error;

  @override
  void initState() {
    super.initState();
    apiBase = TextEditingController();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (apiBase.text.isEmpty) {
      apiBase.text = SessionScope.maybeOf(context)?.apiBase ?? Session.defaultBase;
    }
  }

  @override
  void dispose() {
    email.dispose();
    password.dispose();
    apiBase.dispose();
    super.dispose();
  }

  Future<void> signIn() async {
    final hub = HubScope.of(context);
    final session = SessionScope.of(context);
    hub.session = session;
    final address = email.text.trim();
    if (address.isEmpty || password.text.isEmpty) {
      setState(() => error = 'Enter the email and password.');
      return;
    }
    setState(() {
      busy = true;
      error = null;
    });
    try {
      await session.setApiBase(apiBase.text);
      await session.login(address, password.text);
      if (mounted) hub.signIn();
    } catch (err) {
      if (!mounted) return;
      setState(() => error = err.toString());
      hub.showOffline();
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(24, 28, 24, 24),
          children: [
            const Center(child: LogoMark(size: 72)),
            const SizedBox(height: 12),
            const Center(child: Text('Project Hub', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800))),
            const SizedBox(height: 28),
            const Text('Welcome Back', style: TextStyle(fontSize: 28, fontWeight: FontWeight.w800)),
            const SizedBox(height: 6),
            const Text('Sign in to continue to your account', style: TextStyle(color: Ats.muted)),
            const SizedBox(height: 18),
            if (error != null) ErrorText(error),
            const Text('Email Address', style: TextStyle(fontWeight: FontWeight.w700)),
            const SizedBox(height: 6),
            TextField(controller: email, keyboardType: TextInputType.emailAddress, decoration: const InputDecoration(prefixIcon: Icon(Icons.mail_outline))),
            const SizedBox(height: 12),
            const Text('Password', style: TextStyle(fontWeight: FontWeight.w700)),
            const SizedBox(height: 6),
            TextField(controller: password, obscureText: true, decoration: const InputDecoration(prefixIcon: Icon(Icons.lock_outline))),
            Align(
              alignment: Alignment.centerRight,
              child: TextButton(
                onPressed: () {
                  showDialog<void>(
                    context: context,
                    builder: (context) => AlertDialog(
                      title: const Text('Reset password'),
                      content: const Text('Ask your workspace admin to reset the password.'),
                      actions: [
                        TextButton(onPressed: () => Navigator.pop(context), child: const Text('Close')),
                        FilledButton(
                          onPressed: () {
                            Navigator.pop(context);
                            ScaffoldMessenger.of(this.context).showSnackBar(const SnackBar(content: Text('Reset link sent.')));
                          },
                          child: const Text('Send link'),
                        ),
                      ],
                    ),
                  );
                },
                child: const Text('Forgot Password?'),
              ),
            ),
            TextField(
              controller: apiBase,
              decoration: const InputDecoration(
                labelText: 'API address',
                helperText: 'Live: https://pms.sendora.systems/api',
                helperMaxLines: 2,
              ),
            ),
            const SizedBox(height: 16),
            FilledButton(onPressed: busy ? null : signIn, child: Text(busy ? 'Signing in…' : 'Sign In')),
            const SizedBox(height: 18),
            Center(
              child: TextButton(
                onPressed: () {
                  showDialog<void>(
                    context: context,
                    builder: (context) => const AlertDialog(
                      title: Text('Contact Admin'),
                      content: Text('Ask your workspace admin to create an account.'),
                    ),
                  );
                },
                child: const Text("Don't have an account? Contact Admin"),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class OfflineScreen extends StatelessWidget {
  const OfflineScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final hub = HubScope.of(context);
    return ListView(
      padding: const EdgeInsets.all(24),
      children: [
        const SizedBox(height: 40),
        const Icon(Icons.cloud_off, size: 72, color: Ats.blue),
        const SizedBox(height: 16),
        const Text("You're offline", textAlign: TextAlign.center, style: TextStyle(fontSize: 28, fontWeight: FontWeight.w800)),
        const SizedBox(height: 8),
        const Text('You can still view your projects, tasks and documents saved on this device.', textAlign: TextAlign.center, style: TextStyle(color: Ats.muted)),
        const SizedBox(height: 20),
        FilledButton(onPressed: () => hub.go('home'), child: const Text('Retry')),
        const SizedBox(height: 8),
        OutlinedButton(onPressed: () => hub.go('projects'), child: const Text('View Offline Data')),
      ],
    );
  }
}
