import 'package:flutter/material.dart';

enum AppMode { accounts, daily }

class SinaApp extends StatelessWidget {
  const SinaApp({super.key, required this.mode});

  final AppMode mode;

  @override
  Widget build(BuildContext context) {
    final isDaily = mode == AppMode.daily;
    final title = isDaily ? 'دفتر اليومية' : 'دفتر الحساب';
    return MaterialApp(
      title: 'Sina Pure Foods - $title',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        brightness: Brightness.dark,
        scaffoldBackgroundColor: const Color(0xFF081321),
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFF0B9B78),
          brightness: Brightness.dark,
          surface: const Color(0xFF102238),
        ),
        appBarTheme: const AppBarTheme(
          backgroundColor: Color(0xFF0B1A2B),
          foregroundColor: Colors.white,
          centerTitle: true,
        ),
        cardTheme: CardThemeData(
          color: const Color(0xFF102238),
          elevation: 0,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(18),
            side: const BorderSide(color: Color(0xFF20364B)),
          ),
        ),
      ),
      home: Directionality(
        textDirection: TextDirection.rtl,
        child: _StarterHome(title: title, isDaily: isDaily),
      ),
    );
  }
}

class _StarterHome extends StatelessWidget {
  const _StarterHome({required this.title, required this.isDaily});

  final String title;
  final bool isDaily;

  static const _accountSections = <String>[
    'الرئيسية',
    'الحسابات',
    'العملاء والموردون',
    'المخزون',
    'المشتريات والمبيعات',
    'التحصيلات والمدفوعات',
    'العمالة والمصاريف',
    'الأرباح ورأس المال',
    'التقارير والطباعة',
    'الإعدادات والنسخ الاحتياطي',
  ];

  static const _dailySections = <String>[
    'جلابة ومبيعات',
    'مشتريات',
    'العمالة والنوالات',
    'التخريط وأنفار النوالة',
    'التحصيلات والمدفوعات',
    'العربيات والمشاوير',
    'العدة والمديونية',
    'سجل الأيام',
    'التقارير',
  ];

  @override
  Widget build(BuildContext context) {
    final sections = isDaily ? _dailySections : _accountSections;
    return Scaffold(
      appBar: AppBar(
        title: Text(title, style: const TextStyle(fontWeight: FontWeight.w700)),
        actions: const [
          Padding(
            padding: EdgeInsetsDirectional.only(end: 16),
            child: Icon(Icons.account_circle_outlined, size: 27),
          ),
        ],
      ),
      body: LayoutBuilder(
        builder: (context, constraints) {
          final columns = constraints.maxWidth >= 900
              ? 4
              : constraints.maxWidth >= 600
                  ? 3
                  : 2;
          return Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(18),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'SINA PURE FOODS',
                          style: TextStyle(
                            color: Color(0xFF43D6AE),
                            letterSpacing: 1.5,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        const SizedBox(height: 8),
                        Text(
                          title,
                          style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                                fontWeight: FontWeight.bold,
                              ),
                        ),
                        const SizedBox(height: 6),
                        const Text(
                          'نسخة مستقلة — مرحلة تأسيس الواجهة',
                          style: TextStyle(color: Color(0xFFB5C5D6)),
                        ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 14),
                Expanded(
                  child: GridView.builder(
                    gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                      crossAxisCount: columns,
                      crossAxisSpacing: 12,
                      mainAxisSpacing: 12,
                      childAspectRatio: 1.55,
                    ),
                    itemCount: sections.length,
                    itemBuilder: (context, index) => Card(
                      child: InkWell(
                        borderRadius: BorderRadius.circular(18),
                        onTap: () => ScaffoldMessenger.of(context).showSnackBar(
                          SnackBar(content: Text('سيتم تنفيذ قسم: ${sections[index]}')),
                        ),
                        child: Padding(
                          padding: const EdgeInsets.all(12),
                          child: Column(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Icon(
                                _iconFor(index),
                                color: const Color(0xFF43D6AE),
                                size: 28,
                              ),
                              const SizedBox(height: 9),
                              Text(
                                sections[index],
                                textAlign: TextAlign.center,
                                style: const TextStyle(fontWeight: FontWeight.w600),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          );
        },
      ),
    );
  }

  IconData _iconFor(int index) {
    const icons = <IconData>[
      Icons.dashboard_outlined,
      Icons.people_alt_outlined,
      Icons.groups_outlined,
      Icons.inventory_2_outlined,
      Icons.shopping_bag_outlined,
      Icons.payments_outlined,
      Icons.badge_outlined,
      Icons.directions_car_outlined,
      Icons.calendar_month_outlined,
      Icons.analytics_outlined,
    ];
    return icons[index % icons.length];
  }
}
