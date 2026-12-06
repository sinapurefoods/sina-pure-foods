Sina Pure Foods — PWA package

Contents
- index.html: your supplied latest site with the three requested changes and PWA cache version v22
- manifest.webmanifest: app name, icon and standalone display settings
- service-worker.js: caches the app shell and successfully loaded libraries for later visits
- icons/: app icons generated from the logo embedded in the supplied site

Deployment
1. Upload the CONTENTS of this folder to the website's HTTPS document root (keep index.html at the root).
2. Ensure the hosting serves manifest.webmanifest as application/manifest+json (application/manifest+json or application/json are both commonly accepted) and service-worker.js as application/javascript.
3. Open the HTTPS website once while online. On supported browsers use “تثبيت التطبيق” or the browser menu > Install app / Add to Home Screen. On desktop Chrome/Edge use the install icon in the address bar or menu.

Important offline limitation
This is a PWA shell conversion, not a rewrite of the accounting data layer. The supplied site uses Google sign-in and Firebase Firestore for authentication and account data. The service worker can retain the site shell and cached libraries, but signing in, syncing, and accessing the live accounting book still require an internet connection. This package does NOT claim offline accounting or offline data entry. True offline accounting requires a deliberate local database + queued sync/conflict-resolution implementation and testing against the existing Firebase security model.

Store publishing
This package installs directly from the HTTPS website. Google Play / Microsoft Store publication is a separate optional packaging and review process.

Update existing installation
- Upload/replace the contents of hwary_work on the same HTTPS website root (do not just open the ZIP).
- The service worker cache was bumped to v22 so the installed PWA can activate the new index.html.
- After upload, close the installed app completely, reopen it while online, and if it still shows old content, clear the site's stored data/cache in the browser and reopen.


الإصدار v22 — إضافة تصوير كارتة المبيعات: من نافذة إضافة عملية بيع اضغط زر تصوير كارتة المبيعات، اسمح للكاميرا، ثم راجع البيانات المستخرجة وعدّلها قبل الحفظ. تتطلب قراءة OCR اتصالًا بالإنترنت عند أول استخدام لتحميل محرك القراءة وبيانات اللغة العربية والإنجليزية. قراءة الخط اليدوي قد لا تكون دقيقة؛ لا تحفظ قبل مراجعة كل خانة.


تحديث إضافي - اختيار صورة كارتة المبيعات:
- تمت إضافة خيارين منفصلين داخل شاشة تسجيل المبيعات: تصوير بالكاميرا (يفضل الكاميرا الخلفية) واختيار صورة محفوظة من المعرض.
- الخياران يرسلان الصورة إلى مسار قراءة OCR نفسه.
- تمت إضافة إعادة استخدام محرك OCR بعد تحميله أول مرة، مع تجهيز الصورة وتكبير الصور الصغيرة مع ضبط أبعاد الصور الكبيرة وتحسين تباينها لتقليل زمن المعالجة.
- تظهر حالة التقدم والنص المستخرج للمراجعة. الحقول التي يملؤها OCR تظل بحاجة إلى مراجعة المستخدم قبل الضغط على حفظ.
- يحتاج OCR إلى اتصال إنترنت لتحميل مكتبة Tesseract وبيانات اللغة عند أول استخدام.


الإصدار v22 — تحسين قراءة كارتة المبيعات: تحسين تجهيز الصور والتباين، تنفيذ محاولتي OCR بتخطيطين مختلفين، تقليل دمج السطور المتجاورة، ومنع استخدام أول رقم عشوائي في السطر ككمية. يجب مراجعة كل القيم قبل الاعتماد. لم يتم التحقق من الدقة على صورة كارتة فعلية ضمن هذه النسخة لعدم توفر صورة الكارتة الأصلية للاختبار.


الإصدار v23 — إصلاح قراءة كارتة المبيعات (تعديل كود OCR الحالي فقط، دون المساس ببقية البرنامج):
- تحسين الصورة تلقائيًا: إزالة الظلال وعدم انتظام الإضاءة، مط التباين، وتعديل ميل الصفحة عند وجوده.
- كان عرض الصورة المستخدم لتحديد الأعمدة قيمة ثابتة (1900) بدل العرض الفعلي؛ صار يُستخدم العرض الفعلي، ويُفضَّل تحديد الأعمدة من خطوط الجدول ثم من عناوين الأعمدة ثم من النسب الافتراضية.
- عدم إسقاط الصفوف: كل سطر مقروء يظهر في الجدول، ويُضاف صف فارغ عند اكتشاف فجوة تدل على صف لم يُقرأ.
- منع الخلط: التاريخ من عمود التاريخ فقط (أو نص بصيغة تاريخ صريحة)، ولا يُقبل في الكمية/السعر/الخصم إلا رقم واحد واضح؛ أي خانة فيها رقمان أو فاصلة غامضة (مثل 1,200) أو ثقة منخفضة تبقى فارغة.
- لا تخمين: النوع والدرجة والتاريخ لم تعد تأخذ قيمًا افتراضية (كانت قطع/درجة أولى/تاريخ اليوم)؛ تبقى فارغة وتظهر بإطار أحمر حتى تُستكمل. القراءة غير المؤكدة تظهر كنص باهت (placeholder) فقط ولا تُحفظ.
- قراءة ثانية لخانات التاريخ والكمية الفارغة فقط بقصّ الخانة وقراءتها كأرقام (عربية/هندية/إنجليزية).
- جدول مراجعة قابل للتعديل (إضافة/حذف/تعديل) مع تحقق كامل قبل الاعتماد، ولا يُضاف شيء للعميل قبل الضغط على اعتماد.
- Service Worker: رقم الكاش v23 + إضافة مضيف بيانات اللغة لتخزينها بعد أول تحميل.
ملاحظة صريحة: لم تتوفر صور الكارتة الأصلية لهذا الاختبار؛ جُرّب المنطق ببيانات تركيبية فقط. اختبر على كارتتك الفعلية قبل الاعتماد.
