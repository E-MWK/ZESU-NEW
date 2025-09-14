# موقع اتحاد طلاب هندسة الزقازيق
# Zagazig Engineering Union Website

موقع ويب ثابت لاتحاد طلاب هندسة الزقازيق يوفر نظام إدارة محتوى شامل للطلاب وأعضاء هيئة التدريس.

## المميزات الرئيسية

### 🏛️ إدارة الأقسام
- 8 أقسام (إعدادي + 7 أقسام هندسية)
- نظام ألوان مخصص لكل قسم
- عرض معلومات شاملة عن كل قسم

### 📚 المناهج الدراسية
- عرض المناهج لجميع السنوات والفصول الدراسية
- معلومات تفصيلية عن كل مادة
- نظام الساعات المعتمدة والمتطلبات السابقة

### 📄 النشرات الأسبوعية
- نشرات مخصصة لكل أسبوع دراسي
- محتوى منظم حسب القسم والسنة والفصل
- نظام تنقل سهل بين الأسابيع

### 🔔 نظام التنبيهات
- تنبيهات الامتحانات والواجبات
- إعلانات مهمة للطلاب
- تصفية حسب القسم والنوع والتاريخ

### 🔍 البحث الشامل
- بحث عبر جميع محتويات الموقع
- نتائج فورية أثناء الكتابة
- بحث في الأقسام والمواد والنشرات والتنبيهات

## البنية التقنية

### التقنيات المستخدمة
- **HTML5**: هيكل الصفحات
- **CSS3**: التصميم والتخطيط مع دعم RTL
- **JavaScript ES6+**: الوظائف التفاعلية
- **JSON**: إدارة البيانات

### الميزات التقنية
- **تصميم متجاوب**: يعمل على جميع الأجهزة
- **دعم RTL**: واجهة عربية كاملة
- **بدون خادم**: موقع ثابت قابل للاستضافة
- **معمارية معيارية**: كود منظم وقابل للصيانة

## بنية المشروع

```
e:\ZESU NEW\
├── index.html              # الصفحة الرئيسية
├── departments.html        # صفحة الأقسام
├── department.html         # صفحة القسم المحدد
├── year.html              # صفحة السنة الدراسية
├── week.html              # صفحة الأسبوع
├── curricula.html         # صفحة المناهج
├── alerts.html            # صفحة التنبيهات
├── test.html              # صفحة الاختبارات
├── styles.css             # ملف الأنماط الرئيسي
├── data/
│   ├── departments.json   # بيانات الأقسام
│   ├── curricula/         # ملفات المناهج
│   ├── bulletins/         # النشرات الأسبوعية
│   └── alerts/            # ملفات التنبيهات
└── js/
    ├── utils.js           # الوظائف المساعدة
    ├── search.js          # وظائف البحث
    ├── main.js            # التهيئة الرئيسية
    ├── index.js           # صفحة الرئيسية
    ├── departments.js     # صفحة الأقسام
    ├── department.js      # صفحة القسم
    ├── year.js            # صفحة السنة
    ├── week.js            # صفحة الأسبوع
    ├── curricula.js       # صفحة المناهج
    ├── alerts.js          # صفحة التنبيهات
    └── test.js            # ملف الاختبارات
```

## الأقسام المدعومة

1. **السنة الإعدادية** (prep) - #2196F3
2. **المدني** (civil) - #4CAF50
3. **المعمار** (architecture) - #FF9800
4. **الكهرباء** (electrical) - #FFC107
5. **الميكانيكا** (mechanical) - #9C27B0
6. **الحاسبات** (computers) - #00BCD4
7. **الاتصالات** (communications) - #E91E63
8. **البترول** (petroleum) - #795548

## التشغيل والاستخدام

### متطلبات التشغيل
- خادم ويب محلي أو استضافة ثابتة
- متصفح حديث يدعم ES6+

### طرق التشغيل

#### 1. الخادم المحلي
```bash
# استخدام Python
python -m http.server 8000

# استخدام Node.js
npx http-server

# استخدام PHP
php -S localhost:8000
```

#### 2. VS Code Live Server
1. تثبيت امتداد Live Server
2. النقر بالزر الأيمن على index.html
3. اختيار "Open with Live Server"

#### 3. الاستضافة الثابتة
- GitHub Pages
- Netlify
- Vercel
- أي خدمة استضافة ثابتة

### الاختبار
افتح `test.html` في المتصفح لتشغيل اختبارات شاملة للتأكد من عمل جميع الوظائف.

## إدارة المحتوى

### إضافة قسم جديد
1. تحديث `data/departments.json`
2. إضافة ألوان القسم في CSS
3. إنشاء ملفات المناهج والتنبيهات

### إضافة مناهج جديدة
1. إنشاء ملف JSON في `data/curricula/`
2. تحديد السنوات والفصول والمواد
3. إضافة الساعات المعتمدة والمتطلبات

### إضافة نشرات أسبوعية
1. إنشاء ملف JSON في `data/bulletins/`
2. تنظيم المحتوى حسب الأسابيع
3. إضافة معلومات المواد والمواضيع

### إضافة تنبيهات
1. إنشاء أو تحديث ملف JSON في `data/alerts/`
2. تحديد نوع التنبيه والأهمية
3. إضافة التاريخ والوصف

## المطورون

تم تطوير هذا الموقع بواسطة GitHub Copilot بناءً على متطلبات محددة لاتحاد طلاب هندسة الزقازيق.

## الترخيص

هذا المشروع مخصص لاتحاد طلاب هندسة الزقازيق للاستخدام التعليمي والإداري.

---

## English Version

A comprehensive static website for Zagazig Engineering Union providing content management for students and faculty.

### Key Features
- 8 departments with custom color schemes
- Comprehensive curricula management
- Weekly bulletins system
- Smart alerts and notifications
- Global search functionality
- RTL Arabic interface with responsive design

### Technical Stack
- HTML5, CSS3, JavaScript ES6+
- JSON-based content management
- No backend required
- Mobile-responsive design
- RTL language support

### Quick Start
1. Set up a local server
2. Open `index.html` in browser
3. Use `test.html` for functionality testing

### Deployment
Compatible with all static hosting services including GitHub Pages, Netlify, and Vercel.