Sina Pure Foods — PWA package

Contents
- index.html: your supplied latest site with the three requested changes and PWA cache version v21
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
- The service worker cache was bumped to v21 so the installed PWA can activate the new index.html.
- After upload, close the installed app completely, reopen it while online, and if it still shows old content, clear the site's stored data/cache in the browser and reopen.


الإصدار v21 — إضافة تصوير كارتة المبيعات: من نافذة إضافة عملية بيع اضغط زر تصوير كارتة المبيعات، اسمح للكاميرا، ثم راجع البيانات المستخرجة وعدّلها قبل الحفظ. تتطلب قراءة OCR اتصالًا بالإنترنت عند أول استخدام لتحميل محرك القراءة وبيانات اللغة العربية والإنجليزية. قراءة الخط اليدوي قد لا تكون دقيقة؛ لا تحفظ قبل مراجعة كل خانة.


الإصدار v21 — ضبط أولوية السعر اليدوي: الأسعار القديمة المحفوظة تُعامل كسعر يدوي ولا تُستبدل، والسعر التلقائي الجديد يُعلَّم صراحةً حتى يظل قابلاً للتحديث حسب فترة التاريخ. تم تحسين تحديث سعر التخريط والمبيعات عند تغيير الصنف أو التاريخ أو الدرجة، ومنع انتقال سعر صنف سابق إلى صنف لا توجد له تسعيرة.


الإصدار v21 — إصلاح تحديث السعر داخل نافذة العملية: تمرير درجة المبيعات صراحةً عند البحث عن السعر، وربط سعر التخريط بالفترة المرجعية مع الاحتفاظ بسعر الصنف المحفوظ كخيار احتياطي. إعادة تحديث السعر عند تغيير الصنف أو الدرجة أو التاريخ، مع عدم استبدال السعر الذي يدخله المستخدم يدويًا.
