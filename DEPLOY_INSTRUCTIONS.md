# تعليمات رفع المشروع على GitHub

## الخطوات:

### 1. تشغيل الأوامر المحلية:
افتح Command Prompt أو PowerShell وشغل:

```bash
cd "c:\Users\Ali\Desktop\pharmacy"
git init
git add .
git commit -m "Initial commit for pharmacy management system"
```

### 2. إنشاء مستودع على GitHub:
- اذهب إلى https://github.com
- اضغط "New repository"
- أدخل اسم: `pharmacy`
- لا تضع README أو .gitignore (موجودان بالفعل)
- اضغط "Create repository"

### 3. ربط المستودع المحلي بالـ GitHub:
انسخ رابط المستودع (مثل: https://github.com/yourusername/pharmacy.git)

ثم شغل:

```bash
git remote add origin YOUR_REPOSITORY_URL
git push -u origin main
```

### 4. تفعيل GitHub Pages:
- في صفحة المستودع على GitHub
- اذهب إلى Settings > Pages
- اضبط Source على "GitHub Actions"
- انتظر دقائق قليلة حتى يتم البناء

### 5. الوصول للموقع:
الموقع سيكون متاحًا على: `https://yourusername.github.io/pharmacy/`

## ملاحظات:
- تأكد من تثبيت Git على جهازك
- إذا واجهت مشاكل، تأكد من تسجيل الدخول إلى GitHub في Git