import 'package:flutter/material.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const ThreadzApp());
}

class ThreadzApp extends StatelessWidget {
  const ThreadzApp({super.key});
  @override
  Widget build(BuildContext context) => MaterialApp(
    title: 'THREADZ', debugShowCheckedModeBanner: false,
    theme: ThemeData(useMaterial3: true, colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF171717)), scaffoldBackgroundColor: const Color(0xFFFAF9F6)),
    home: const StorefrontHome(),
  );
}

class StorefrontHome extends StatelessWidget {
  const StorefrontHome({super.key});
  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('THREADZ', style: TextStyle(fontWeight: FontWeight.w800, letterSpacing: 3)), centerTitle: true),
    body: Center(child: Padding(padding: const EdgeInsets.all(28), child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
      const Text('STYLE THAT MOVES WITH YOU', textAlign: TextAlign.center, style: TextStyle(letterSpacing: 2, fontSize: 12, fontWeight: FontWeight.w600)),
      const SizedBox(height: 18), const Text('A considered wardrobe,\nfor every day.', textAlign: TextAlign.center, style: TextStyle(fontSize: 34, height: 1.12, fontWeight: FontWeight.w700)),
      const SizedBox(height: 14), Text('The THREADZ mobile shopping experience is being prepared.', textAlign: TextAlign.center, style: Theme.of(context).textTheme.bodyLarge),
    ]))),
  );
}
