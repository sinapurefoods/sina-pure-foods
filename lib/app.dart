import 'dart:convert';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/material.dart';
import 'package:google_sign_in/google_sign_in.dart';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

enum AppMode { accounts, daily }

class SinaApp extends StatelessWidget {
  const SinaApp({super.key, required this.mode});
  final AppMode mode;

  @override
  Widget build(BuildContext context) => MaterialApp(
        title: mode == AppMode.daily ? 'دفتر اليومية' : 'دفتر الحساب',
        debugShowCheckedModeBanner: false,
        theme: ThemeData(
          useMaterial3: true,
          brightness: Brightness.dark,
          scaffoldBackgroundColor: const Color(0xFF081321),
          colorScheme: ColorScheme.fromSeed(
            seedColor: const Color(0xFF0E8B68),
            brightness: Brightness.dark,
            surface: const Color(0xFF102438),
          ),
          appBarTheme: const AppBarTheme(
            backgroundColor: Color(0xFF0B1A2B),
            foregroundColor: Colors.white,
            centerTitle: true,
          ),
          cardTheme: CardThemeData(
            color: const Color(0xFF102438),
            elevation: 0,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(16),
              side: const BorderSide(color: Color(0xFF294357)),
            ),
          ),
        ),
        home: _AppGate(mode: mode),
      );
}

class _FirebaseConfig {
  static const apiKey = 'AIzaSyCkSTXoDBtC_QHp0ta4gbESgdm-Jd1K_Pw';
  static const projectId = 'sina-pure';
  static const authDomain = 'sina-pure.firebaseapp.com';
  static const senderId = '33166435438';
  static const webClientId =
      '33166435438-t7crtign0dmn35j9mlag3eg6muvon1bb.apps.googleusercontent.com';
  static const storageBucket = 'sina-pure.firebasestorage.app';
  static const accountsAppId = '1:33166435438:android:837acc5161c8f23985727f';
  static const dailyAppId = '1:33166435438:android:899b526ac97c263785727f';
  static const api = 'https://sina-pure-api-2026.sinapurefoods.workers.dev';
}

class _AppGate extends StatefulWidget {
  const _AppGate({required this.mode});
  final AppMode mode;

  @override
  State<_AppGate> createState() => _AppGateState();
}

class _AppGateState extends State<_AppGate> {
  bool _starting = true;
  bool _signingIn = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _initialize();
  }

  Future<void> _initialize() async {
    try {
      await Firebase.initializeApp(
        options: FirebaseOptions(
          apiKey: _FirebaseConfig.apiKey,
          appId: widget.mode == AppMode.daily
              ? _FirebaseConfig.dailyAppId
              : _FirebaseConfig.accountsAppId,
          messagingSenderId: _FirebaseConfig.senderId,
          projectId: _FirebaseConfig.projectId,
          authDomain: _FirebaseConfig.authDomain,
          storageBucket: _FirebaseConfig.storageBucket,
        ),
      );
      await GoogleSignIn.instance.initialize(
        serverClientId: _FirebaseConfig.webClientId,
      );
    } catch (e) {
      _error = 'تعذر تهيئة التطبيق: $e';
    }
    if (mounted) setState(() => _starting = false);
  }

  Future<void> _signIn() async {
    setState(() {
      _signingIn = true;
      _error = null;
    });
    try {
      final google = await GoogleSignIn.instance.authenticate();
      final auth = google.authentication;
      final credential = GoogleAuthProvider.credential(idToken: auth.idToken);
      await FirebaseAuth.instance.signInWithCredential(credential);
    } on GoogleSignInException catch (e) {
      _error = e.code == GoogleSignInExceptionCode.canceled
          ? 'تم إلغاء اختيار الحساب.'
          : 'تعذر تسجيل الدخول عبر Google: ${e.description ?? e.code.name}';
    } on FirebaseAuthException catch (e) {
      _error = 'تعذر إكمال تسجيل الدخول: ${e.message ?? e.code}';
    } catch (e) {
      _error = 'حدث خطأ أثناء تسجيل الدخول: $e';
    } finally {
      if (mounted) setState(() => _signingIn = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_starting) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }
    if (FirebaseAuth.instance.currentUser != null) {
      return _BookHome(mode: widget.mode);
    }
    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 420),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  const Icon(Icons.account_balance, size: 76,
                      color: Color(0xFF43D6AE)),
                  const SizedBox(height: 18),
                  Text(
                    widget.mode == AppMode.daily ? 'دفتر اليومية' : 'دفتر الحساب',
                    style: const TextStyle(
                        fontSize: 28, fontWeight: FontWeight.bold),
                  ),
                  const SizedBox(height: 8),
                  const Text('SINA PURE FOODS',
                      style: TextStyle(
                          color: Color(0xFFE0B75A),
                          letterSpacing: 2,
                          fontWeight: FontWeight.w700)),
                  const SizedBox(height: 30),
                  SizedBox(
                    width: double.infinity,
                    child: FilledButton.icon(
                      onPressed: _signingIn ? null : _signIn,
                      icon: _signingIn
                          ? const SizedBox(
                              width: 18,
                              height: 18,
                              child: CircularProgressIndicator(strokeWidth: 2))
                          : const Icon(Icons.login),
                      label: const Text('تسجيل الدخول بحساب Google'),
                    ),
                  ),
                  if (_error != null) ...[
                    const SizedBox(height: 16),
                    Text(_error!,
                        textAlign: TextAlign.center,
                        style: const TextStyle(color: Color(0xFFFF8A80))),
                  ],
                  const SizedBox(height: 18),
                  const Text(
                    'يتم التحقق من صلاحية الحساب من الخادم قبل عرض البيانات.',
                    textAlign: TextAlign.center,
                    style: TextStyle(color: Color(0xFFB5C5D6), fontSize: 12),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _BookHome extends StatefulWidget {
  const _BookHome({required this.mode});
  final AppMode mode;

  @override
  State<_BookHome> createState() => _BookHomeState();
}

class _BookHomeState extends State<_BookHome> {
  static const _api = _FirebaseConfig.api;
  Map<String, dynamic>? _book;
  String _status = 'جارٍ تحميل الدفتر…';
  String? _role;
  bool _busy = false;
  bool _offline = false;

  String get _cacheKey =>
      'sina-book-${widget.mode.name}-${FirebaseAuth.instance.currentUser!.uid}';

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<Map<String, dynamic>> _request(
      String path, {String method = 'GET', Map<String, dynamic>? body}) async {
    final user = FirebaseAuth.instance.currentUser;
    if (user == null) throw Exception('انتهت جلسة الدخول.');
    Future<http.Response> send(bool forceRefresh) async {
      final token = await user.getIdToken(forceRefresh);
      return http.Request(method, Uri.parse('$_api$path'))
        ..headers.addAll({
          'Authorization': 'Bearer $token',
          'Content-Type': 'application/json',
        })
        ..body = body == null ? '' : jsonEncode(body);
    }
    final request = await send(false);
    var response = await http.Response.fromStream(await request.send());
    if (response.statusCode == 401) {
      final retry = await send(true);
      response = await http.Response.fromStream(await retry.send());
    }
    Map<String, dynamic> decoded = {};
    try {
      final value = jsonDecode(response.body);
      if (value is Map<String, dynamic>) decoded = value;
    } catch (_) {}
    if (response.statusCode < 200 || response.statusCode >= 300) {
      throw Exception(decoded['error'] ?? decoded['message'] ??
          'خطأ من الخادم (${response.statusCode})');
    }
    return decoded;
  }

  Future<void> _load() async {
    final prefs = await SharedPreferences.getInstance();
    final cached = prefs.getString(_cacheKey);
    if (cached != null) {
      try {
        final parsed = jsonDecode(cached);
        if (parsed is Map<String, dynamic>) {
          setState(() {
            _book = parsed;
            _status = 'تم فتح نسخة الجهاز — جارٍ فحص المزامنة';
          });
        }
      } catch (_) {}
    }
    try {
      final result = await _request('/api/account');
      final data = result['data'];
      if (data is! Map<String, dynamic>) {
        throw Exception('لم تصل بيانات دفتر الحسابات من قاعدة البيانات.');
      }
      await prefs.setString(_cacheKey, jsonEncode(data));
      if (!mounted) return;
      setState(() {
        _book = data;
        _role = result['role']?.toString();
        _offline = false;
        _status = _role == 'viewer'
            ? 'متصل — حساب عرض فقط'
            : 'متصل ومتزامن مع قاعدة البيانات';
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _offline = true;
        _status = _book == null
            ? 'تعذر تحميل الدفتر: $e'
            : 'وضع عدم الاتصال — البيانات المحفوظة على الجهاز';
      });
    }
  }

  Future<void> _sync() async {
    if (_busy) return;
    setState(() {
      _busy = true;
      _status = 'جارٍ فحص المزامنة…';
    });
    try {
      final result = await _request('/api/account');
      final data = result['data'];
      if (data is! Map<String, dynamic>) {
        throw Exception('استجابة الخادم لا تحتوي على بيانات دفتر صالحة.');
      }
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString(_cacheKey, jsonEncode(data));
      if (!mounted) return;
      setState(() {
        _book = data;
        _role = result['role']?.toString();
        _offline = false;
        _status = 'تم تحديث نسخة الجهاز من قاعدة البيانات.';
      });
    } catch (e) {
      if (mounted) setState(() => _status = 'فشلت المزامنة: $e');
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Future<void> _signOut() async {
    await FirebaseAuth.instance.signOut();
    await GoogleSignIn.instance.signOut();
    if (!mounted) return;
    Navigator.of(context).pushAndRemoveUntil(
      MaterialPageRoute(builder: (_) => _AppGate(mode: widget.mode)),
      (_) => false,
    );
  }

  @override
  Widget build(BuildContext context) {
    final email = FirebaseAuth.instance.currentUser?.email ?? '';
    final sections = widget.mode == AppMode.daily
        ? const ['جلابة ومبيعات', 'مشتريات', 'العمالة والنوالات',
            'التخريط وأنفار النوالة', 'التحصيلات والمدفوعات',
            'العربيات والمشاوير', 'العدة والمديونية', 'سجل الأيام', 'التقارير']
        : const ['الرئيسية', 'الحسابات', 'العملاء والموردون', 'المخزون',
            'المشتريات والمبيعات', 'التحصيلات والمدفوعات',
            'العمالة والمصاريف', 'الأرباح ورأس المال', 'التقارير والطباعة'];
    final counts = _book?['d'] is Map ? _book!['d'] as Map : const {};
    return Scaffold(
      appBar: AppBar(
        title: Text(widget.mode == AppMode.daily ? 'دفتر اليومية' : 'دفتر الحساب'),
        actions: [
          IconButton(
            tooltip: 'تحديث ومزامنة',
            onPressed: _busy ? null : _sync,
            icon: const Icon(Icons.sync),
          ),
          IconButton(
            tooltip: 'تسجيل الخروج',
            onPressed: _signOut,
            icon: const Icon(Icons.logout),
          ),
        ],
      ),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text('SINA PURE FOODS',
                        style: TextStyle(
                            color: Color(0xFFE0B75A),
                            fontWeight: FontWeight.bold,
                            letterSpacing: 1.5)),
                    const SizedBox(height: 8),
                    Text(email, textDirection: TextDirection.ltr),
                    const SizedBox(height: 8),
                    Row(children: [
                      Icon(_offline ? Icons.cloud_off : Icons.cloud_done,
                          color: _offline
                              ? const Color(0xFFFF8A80)
                              : const Color(0xFF43D6AE)),
                      const SizedBox(width: 8),
                      Expanded(child: Text(_status)),
                    ]),
                    if (_role != null)
                      Padding(
                        padding: const EdgeInsets.only(top: 6),
                        child: Text(_role == 'viewer'
                            ? 'صلاحية: عرض فقط'
                            : 'صلاحية: مالك'),
                      ),
                  ],
                ),
              ),
            ),
            if (_book == null)
              const Padding(
                padding: EdgeInsets.all(30),
                child: Center(child: Text('لا توجد نسخة محلية متاحة بعد.')),
              )
            else ...[
              Text('أقسام الدفتر',
                  style: Theme.of(context).textTheme.titleLarge),
              const SizedBox(height: 10),
              GridView.builder(
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                itemCount: sections.length,
                gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                  crossAxisCount: 2,
                  crossAxisSpacing: 10,
                  mainAxisSpacing: 10,
                  childAspectRatio: 1.55,
                ),
                itemBuilder: (context, index) {
                  final keys = counts.keys.toList();
                  final key = keys.isEmpty ? '' : keys[index % keys.length];
                  final value = key.isEmpty ? null : counts[key];
                  final count = value is List ? value.length : 0;
                  return Card(
                    child: Padding(
                      padding: const EdgeInsets.all(12),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          const Icon(Icons.menu_book,
                              color: Color(0xFF43D6AE), size: 25),
                          const SizedBox(height: 7),
                          Text(sections[index],
                              textAlign: TextAlign.center,
                              style: const TextStyle(fontWeight: FontWeight.w700)),
                          const SizedBox(height: 4),
                          Text('$count سجل',
                              style: const TextStyle(
                                  color: Color(0xFFB5C5D6), fontSize: 12)),
                        ],
                      ),
                    ),
                  );
                },
              ),
            ],
          ],
        ),
      ),
    );
  }
}
