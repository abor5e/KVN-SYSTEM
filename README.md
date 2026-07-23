# 🤖 Discord Bot — Professional Modular Architecture

بوت Discord احترافي مبني بـ Node.js وdiscord.js v14 مع هيكلية قابلة للتوسع.

---

## 📁 هيكل المشروع

```
src/
├── index.js                    # نقطة البداية
├── deploy-commands.js          # تسجيل Slash Commands
├── config/
│   └── config.js               # ملف الإعدادات
├── handlers/
│   ├── commandHandler.js       # تحميل الأوامر
│   ├── eventHandler.js         # تحميل الأحداث
│   └── moduleHandler.js        # تهيئة الأنظمة
├── events/
│   ├── ready.js                # حدث استعداد البوت
│   ├── interactionCreate.js    # معالج التفاعلات
│   └── messageCreate.js        # معالج الرسائل
├── commands/
│   ├── admin/
│   │   ├── setup.js            # إعداد البوت والقنوات
│   │   ├── prices.js           # إدارة الأسعار
│   │   ├── coupons.js          # إدارة الكوبونات
│   │   ├── systems.js          # تفعيل/تعطيل الأنظمة
│   │   └── keywords.js         # الكلمات المفتاحية
│   └── general/
│       └── say.js              # أمر /say
├── systems/
│   ├── ads/
│   │   ├── AdsSystem.js        # نظام الإعلانات
│   │   ├── payment.js          # التحقق من ProBot
│   │   └── adTypes.js          # أنواع الإعلانات
│   ├── coupons/
│   │   └── CouponsSystem.js    # نظام الكوبونات
│   ├── keywords/
│   │   └── KeywordsSystem.js   # نظام الكلمات
│   └── logs/
│       └── LogsSystem.js       # نظام السجلات
├── database/
│   ├── connection.js           # اتصال MongoDB
│   └── models/
│       ├── Settings.js         # إعدادات الجيلد
│       ├── Prices.js           # الأسعار
│       ├── Coupons.js          # الكوبونات
│       ├── Orders.js           # الطلبات
│       ├── Logs.js             # السجلات
│       ├── Users.js            # المستخدمون
│       ├── Systems.js          # حالة الأنظمة
│       ├── Keywords.js         # الكلمات المفتاحية
│       └── Statistics.js       # الإحصائيات
└── utils/
    ├── logger.js               # نظام اللوقات
    ├── embeds.js               # بناة Embeds
    └── permissions.js          # فحص الصلاحيات
```

---

## ⚙️ الإعداد

### 1. المتطلبات
- Node.js 18+
- MongoDB (Atlas أو Local)
- Discord Bot Token

### 2. تثبيت المكتبات
```bash
npm install
```

### 3. إعداد ملف `.env`
```bash
cp .env.example .env
```
ثم عدّل القيم:
```env
DISCORD_TOKEN=your_bot_token
CLIENT_ID=your_client_id
GUILD_ID=your_guild_id         # اختياري
MONGODB_URI=mongodb+srv://...
```

### 4. تسجيل Slash Commands
```bash
npm run deploy
```

### 5. تشغيل البوت
```bash
npm start
# أو للتطوير:
npm run dev
```

---

## 🔧 أوامر الإدارة

| الأمر | الوصف |
|-------|-------|
| `/setup panel #channel` | إرسال لوحة شراء الإعلانات |
| `/setup channels` | تعيين قنوات البوت |
| `/setup store` | تعيين معرف حساب المتجر |
| `/setup admin_role` | إدارة رتب الإدارة |
| `/setup info` | عرض الإعدادات الحالية |
| `/prices set` | تعديل سعر إعلان |
| `/prices view` | عرض أسعار الإعلانات |
| `/coupons create` | إنشاء كوبون |
| `/coupons delete` | حذف كوبون |
| `/coupons toggle` | تفعيل/تعطيل كوبون |
| `/coupons edit` | تعديل كوبون |
| `/coupons list` | عرض الكوبونات |
| `/systems toggle` | تفعيل/تعطيل نظام |
| `/systems status` | حالة الأنظمة |
| `/keywords add` | إضافة كلمة مفتاحية |
| `/keywords delete` | حذف كلمة |
| `/keywords toggle` | تفعيل/تعطيل كلمة |
| `/keywords list` | عرض الكلمات |
| `/say` | إرسال رسالة من البوت |

---

## 🚀 إضافة نوع إعلان جديد

افتح `src/config/config.js` وأضف إلى مصفوفة `adTypes`:

```js
{
  value: 'vip',
  label: '💎 إعلان VIP',
  description: 'إعلان مميز مع منشن خاص',
  mention: '@VIP',
  emoji: '💎',
},
```

لا تحتاج إلى أي تعديل آخر!

---

## 🔧 إضافة أمر جديد

1. أنشئ ملف في `src/commands/admin/` أو `src/commands/general/`
2. اتبع هذا القالب:

```js
module.exports = {
  adminOnly: true,      // اختياري
  system: 'ads',        // اختياري — يُوقف الأمر إذا كان النظام معطلاً
  data: new SlashCommandBuilder()
    .setName('my-command')
    .setDescription('وصف الأمر'),
  async execute(interaction, client) {
    // منطق الأمر
  },
};
```

3. شغّل `npm run deploy` لتسجيل الأمر

---

## 📊 MongoDB Collections

| Collection | الوصف |
|-----------|-------|
| `settings` | إعدادات البوت لكل جيلد |
| `prices` | أسعار الإعلانات |
| `coupons` | كوبونات الخصم |
| `orders` | طلبات الشراء |
| `logs` | سجل العمليات |
| `users` | إحصائيات المستخدمين |
| `systems` | حالة الأنظمة |
| `keywords` | الكلمات المفتاحية |
| `statistics` | إحصائيات الجيلد |

---

## 📝 ملاحظات هامة

- **ProBot User ID:** `282859044593598464` — قابل للتعديل في `config.js`
- **انتهاء الطلبات:** افتراضياً 30 دقيقة، قابل للتعديل في `config.js`
- **الكوبونات:** تُطبَّق على السعر الأصلي قبل الدفع
- **السجلات:** تُحفظ في MongoDB وقناة Discord المحددة
