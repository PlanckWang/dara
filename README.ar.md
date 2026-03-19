# DARA

اللغات: [English](./README.md) | [简体中文](./README.zh-CN.md) | [繁體中文](./README.zh-TW.md) | [Español](./README.es.md) | [Français](./README.fr.md) | [Deutsch](./README.de.md) | [Português](./README.pt.md) | [Русский](./README.ru.md) | [العربية](./README.ar.md) | [日本語](./README.ja.md) | [한국어](./README.ko.md) | [Gàidhlig](./README.gd.md)

DARA هو تطبيق لتوثيق مجموعات البيانات موجّه للبحث العلمي والمشاريع مفتوحة المصدر، ومبني باستخدام Next.js. يقود منشئي مجموعات البيانات عبر مقابلة حوارية، وينظّم النقاش وفق الأقسام السبعة في *Datasheets for Datasets*، ثم يولّد تقرير تقييم قابلًا للمراجعة ويمكن تصديره بصيغة PDF أو Word.

![الصفحة الرئيسية لـ DARA](./screenshots/landing-current.png)

## نظرة عامة

بدلًا من التعامل مع توثيق مجموعات البيانات كنموذج ثابت، يستخدم DARA تدفق مقابلة مدعومًا بنماذج اللغة لمساعدة المستخدمين على شرح:

- لماذا تم إنشاء مجموعة البيانات
- ما الذي تحتويه مجموعة البيانات
- كيف جُمعت البيانات وعولجت
- ما الاستخدامات المناسبة وغير المناسبة لها
- كيف تُوزَّع مجموعة البيانات وكيف تُصان

يتضمن التنفيذ الحالي:

- واجهة مقابلة تجمع بين الأسئلة المهيكلة والإجابات الحرة
- حفظ الجلسات محليًا باستخدام SQLite
- مرحلة تقييم ثانية تحول النص المفرغ إلى تقرير مكتوب
- تصدير بصيغتي PDF و`.docx`
- روابط محدودة لحفظ الجلسات غير المكتملة واستئنافها

## الموقع المنهجي

يستند DARA بشكل صريح إلى *Datasheets for Datasets* لتمنيت غبرو وزملائها. الهدف ليس أتمتة الحكم البشري، بل دعم عمل التوثيق التأملي من خلال واجهة أخف وأكثر حوارية.

وبهذا المعنى، ينبغي فهم DARA على أنه أداة مساعدة في التوثيق، لا بديلًا عن:

- المراجعة الأخلاقية
- المراجعة القانونية
- اختبارات التحيز والمتانة
- التشاور متعدد التخصصات
- الحوكمة المستمرة لمجموعة البيانات

هذا التمييز مهم. فحتى لو كانت ورقة البيانات أو التقرير الناتج عن DARA مكتوبين جيدًا، فهذا لا يضمن بحد ذاته أن مجموعة البيانات آمنة أو عادلة أو مناسبة للنشر.

## ماذا يفعل التطبيق

### 1. يبدأ مقابلة موجهة

تبدأ كل جلسة بسؤال افتتاحي جاهز، ثم تتابع كمقابلة مدعومة بالذكاء الاصطناعي تجمع بين:

- أسئلة اختيار مهيكلة
- ردود نصية حرة
- أسئلة متابعة مرحلية عبر دورة حياة مجموعة البيانات

### 2. يخزن الجلسة محليًا

يستخدم DARA افتراضيًا `better-sqlite3` ويكتب إلى `./data/dara.db`. ويخزن:

- `sessions`
- `messages`
- `reports`

### 3. يدعم الحفظ والاستئناف

يمكن حفظ جلسات المقابلة واستئنافها عبر روابط مميزة برمز. الإعداد الافتراضي يسمح بـ:

- `2` عمليتي حفظ لكل جلسة
- `6` ساعات لصلاحية رابط الاستئناف

يمكن ضبط القيمتين عبر متغيرات البيئة.

### 4. يولد تقرير تقييم

عند اكتمال المقابلة، ينشئ DARA نسخة مقروءة من الحوار ثم يرسلها إلى موجّه ثانٍ لتقييم الجودة والاكتمال. يُبث التقرير داخل الواجهة ثم يُخزن لاحقًا.

### 5. يصدّر التقارير

يمكن تنزيل التقارير المولدة بصيغ:

- `PDF` عبر Playwright مع Chromium
- `DOCX` عبر `@turbodocx/html-to-docx`

## التقنيات المستخدمة

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS 4
- `better-sqlite3`
- Anthropic SDK
- دعم OpenAI-compatible Chat Completions
- Playwright لإنشاء PDF

## البدء السريع

### المتطلبات المسبقة

- Node.js `20.x`
- مفتاح API لـ Anthropic أو لنقطة نهاية متوافقة مع OpenAI

### الإعداد المحلي

```bash
npm install
cp .env.example .env.local
npm run dev
```

ثم افتح [http://localhost:3000](http://localhost:3000) في المتصفح.

## إعدادات البيئة

### Anthropic

```bash
AI_PROVIDER=anthropic
ANTHROPIC_API_KEY=...
ANTHROPIC_MODEL=claude-opus-4-6
ANTHROPIC_EVALUATION_MODEL=claude-opus-4-6
```

اختياري:

- `ANTHROPIC_BASE_URL` للبوابات المتوافقة

### OpenAI-compatible

```bash
AI_PROVIDER=openai-compatible
OPENAI_COMPATIBLE_API_KEY=...
OPENAI_COMPATIBLE_BASE_URL=https://api.openai.com/v1
OPENAI_COMPATIBLE_MODEL=gpt-5.4
OPENAI_COMPATIBLE_EVALUATION_MODEL=gpt-5.4
```

يقبل `OPENAI_COMPATIBLE_BASE_URL` أحد الشكلين التاليين:

- عنوان API أساسي مثل `https://api.openai.com/v1`
- نقطة نهاية كاملة تنتهي بـ `/chat/completions`

### إعدادات التطبيق والجلسة

أهم المتغيرات غير المتعلقة بالنموذج:

- `DATABASE_PATH=./data/dara.db`
- `SESSION_EXPIRY_HOURS=6`
- `MAX_SAVES_PER_SESSION=2`
- `NEXT_PUBLIC_BASE_URL=http://localhost:3000`

## الأوامر

```bash
npm run dev
npm run build
npm run start
npm run lint
```

## تبعيات تصدير التقارير

إذا تم تجاوز تنزيل متصفحات Playwright أثناء التثبيت، فثبّت Chromium يدويًا:

```bash
npx playwright install chromium
```

## بنية المشروع

```text
app/         مسارات تطبيق Next.js ونقاط API
components/  مكونات الواجهة الخاصة بالمقابلة والتقرير
lib/         قاعدة البيانات والموجّهات والتفريغ والتصدير وأدوات الذكاء الاصطناعي
prompts/     موجّهات النظام للمقابلة والتقييم
data/        موقع قاعدة SQLite الافتراضي
screenshots/ أصول بصرية للتوثيق
```

## ملاحظات حول جودة المخرجات

يمكن لـ DARA مساعدة الفرق على إنتاج توثيق أكثر اكتمالًا لمجموعات البيانات، لكن المخرجات المولدة ما زالت تحتاج إلى مراجعة بشرية. عمليًا:

- جودة المقابلة تعتمد على النموذج المُعد
- موثوقية التقرير تعتمد على النص المفرغ وتصميم الموجّه
- مجموعات البيانات الحساسة أو الخاضعة للتنظيم أو عالية المخاطر ما زالت تحتاج إلى خبراء مجال

وبخاصة في مجموعات البيانات المرتبطة بالأشخاص، ينبغي التعامل مع DARA كطبقة ضمن سير عمل أوسع للبيانات المسؤولة.

## المراجع

الأساس المنهجي الرئيسي لهذا المشروع هو:

- T. Gebru et al., “Datasheets for Datasets,” Dec. 01, 2021, arXiv: arXiv:1803.09010. doi: 10.48550/arXiv.1803.09010. متاح عبر [arXiv](https://arxiv.org/abs/1803.09010) و [DOI](https://doi.org/10.48550/arXiv.1803.09010).

صيغة BibTeX المقترحة:

```bibtex
@article{gebru2021datasheets,
  title = {Datasheets for Datasets},
  author = {
    Gebru, Timnit and Morgenstern, Jamie and Vecchione, Briana and
    Vaughan, Jennifer Wortman and Wallach, Hanna and Daume III, Hal and
    Crawford, Kate
  },
  year = {2021},
  journal = {arXiv preprint arXiv:1803.09010},
  doi = {10.48550/arXiv.1803.09010}
}
```

إذا كنت تستخدم DARA في البحث أو التدريس، فمن المناسب الإشارة إلى هذا المستودع وإلى الورقة التأسيسية *Datasheets for Datasets* معًا.

## الترخيص

يُنشر هذا المشروع بموجب [MIT License](./LICENSE).
