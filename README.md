# دفتري — مشروع تصميم مفهومي

نموذج تفاعلي لتطبيق دفتر ديون لأصحاب المحلات، مع دراسة حالة قصيرة.
React + TypeScript + Vite (نفس تقنيات موقع Faisal Tech Studio).

> مشروع تصميمي مفهومي لإظهار طريقة التفكير في المنتج، وليس نظاماً جاهزاً للاستخدام.

## التشغيل محلياً

```bash
npm install
npm run dev      # http://localhost:5176
npm run build    # يتحقق من الأنواع ثم يبني إلى dist
npm run preview
```

## البيانات

تُحفظ على الجهاز (localStorage) وتعمل بدون إنترنت. من تبويب «المزيد» يمكن تصدير نسخة احتياطية واستيرادها.

### المزامنة (اختيارية)

1. `npx wrangler login`
2. `npx wrangler kv namespace create LEDGERS`
3. في `wrangler.jsonc` أزل التعليق عن سطر `kv_namespaces` وضع المعرّف، ثم ارفع التغيير أو شغّل `npm run build && npx wrangler deploy`.

الدمج على مستوى العميل والحركة (الأحدث يغلب، ويعتمد على ساعة الهاتف). Cloudflare KV قد يتأخر نحو دقيقة بين المناطق، وليس فيه قفل للكتابة المتزامنة، فيُعوَّض ذلك في المزامنة التالية.
من يملك رمز المزامنة يرى الدفتر كاملاً، ولا يوجد تشفير من طرف إلى طرف. قبل الاستخدام التجاري يُنصح بحسابات مستخدمين وقاعدة D1.

## التقارير

المتبقي على العملاء، كشف حساب عميل، تقرير السلع، تقرير الفترة. كل تقرير يُشارك بواتساب أو يُنزَّل CSV.
لإضافة تقرير: أضف عنصراً في `REPORTS` داخل `src/Reports.tsx` وحالة جديدة في `ReportBody`.

## التثبيت كتطبيق (PWA)

بعد النشر على Cloudflare (HTTPS) افتح الرابط من هاتفك، ثم من قائمة المتصفح اختر «تثبيت التطبيق».
يفتح بشاشة كاملة (`/?app=1`) بدون إطار الهاتف. للحصول على ملف APK من الرابط المنشور يمكن استخدام pwabuilder.com.

## الرفع إلى GitHub

```bash
git init
git add .
git commit -m "Initial commit: daftar concept"
git branch -M main
git remote add origin https://github.com/USERNAME/daftar-concept.git
git push -u origin main
```

## الربط مع Cloudflare (Workers Builds)

1. في لوحة Cloudflare: **Workers & Pages → Create → Import a repository** واختر المستودع.
2. إعدادات البناء:
   - **Build command:** `npm run build`
   - **Deploy command:** `npx wrangler deploy`
3. بعد ذلك يُنشر الموقع تلقائياً مع كل `git push` على فرع `main`.

أو للنشر اليدوي من جهازك: `npm run build` ثم `npx wrangler deploy`.

ملف `wrangler.jsonc` جاهز ويقدّم مجلد `dist` كموقع ثابت.
