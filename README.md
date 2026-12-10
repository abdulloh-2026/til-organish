# Lingua — AI Language Learning Platform

Shaxsiy AI til o‘qituvchi: **Rus, Ingliz, Nemis** (yangi til qo‘shish oson). React + Vite + Tailwind (frontend), Node.js + Express + MongoDB (backend), Google OAuth, JWT (HttpOnly cookie) va **haqiqiy vision AI API**.

## Imkoniyatlar

- **AI Assistant** — mavzu tushuntirish, aniq sonli lug‘at ("20 ta oson so‘z"), gap tuzish/tekshirish, tarjima, suhbat rejimi (xatolarni tuzatadi).
- **Rasm yuborish** — PNG/JPG/WEBP, drag & drop, Ctrl+V, preview, olib tashlash. Rasm modelga haqiqatan yuboriladi (vision): mashqni yechadi, mavzuni tushuntiradi, so‘zlarni tarjima qiladi. Matn tushunarsiz bo‘lsa, AI buni **ochiq aytadi** (taxminni aniq deb ko‘rsatmaydi).
- **Aniq so‘rovni bajarish** — son, "faqat tarjima", "tushuntirma", "yana N ta", "faqat mening lug‘atimdan" kabi talablar tizim prompti va server tekshiruvi orqali bajariladi. Lug‘at so‘rovlarida server sonni o‘zi sanaydi va yetmasa qayta so‘raydi; takroriy so‘zlar chiqarilmaydi.
- **Sifat nazorati** — rasm tahlili, mavzu tushuntirish va uyga vazifalarda ikkinchi tekshiruv (grammatika, javob kaliti, so‘rovga muvofiqlik). `AI_SECOND_CHECK=false` bilan o‘chiriladi.
- **My Vocabulary** — qo‘shish/tahrirlash/o‘chirish/qidirish/filtr/saralash, yodlangan holati, takroriy so‘z tekshiruvi, AI taklif qilgan so‘zlarni tanlab saqlash.
- **Flashcards** — Leitner takrorlash tizimi: qiyin (xato qilingan) va muddati kelgan so‘zlar ko‘proq chiqadi.
- **Homework** — 10 xil mashq, shaxsiy lug‘atdan yoki mavzu bo‘yicha; natija, foiz, xatolar izohi, "faqat xatolarni qayta ishlash"; hammasi MongoDB’da.
- **Dashboard / Progress** — barcha raqamlar haqiqiy MongoDB ma’lumotlaridan (seriya, kunlik faollik, tillar bo‘yicha statistika).

## 1. Talablar

1. **Node.js 18.18+** (tavsiya: 20 yoki 22) — https://nodejs.org dan LTS versiyani o‘rnating. Tekshirish: `node -v`, `npm -v`.
2. MongoDB Atlas hisobi, Google Cloud hisobi, AI provayder API kaliti (pastda).

## 2. Loyihani ochish va o‘rnatish

```bash
cd ai-language-platform
npm --prefix backend install
npm --prefix frontend install
# yoki bitta buyruq:  npm run install:all
```

## 3. MongoDB Atlas ulash

1. https://www.mongodb.com/cloud/atlas ga kiring → bepul **M0** cluster yarating.
2. **Database Access** → *Add New Database User* (login + parol; parolda maxsus belgilar bo‘lsa URL-kodlang).
3. **Network Access** → *Add IP Address* → lokal sinov uchun *Allow access from anywhere* (`0.0.0.0/0`). Production’da Render IP’lariga cheklash tavsiya etiladi.
4. **Database → Connect → Drivers** → ulanish satrini nusxalang va oxiriga baza nomini qo‘shing:
   `mongodb+srv://USER:PAROL@cluster0.xxxxx.mongodb.net/lingua?retryWrites=true&w=majority`
5. Uni `backend/.env` dagi `MONGODB_URI` ga qo‘ying. Kolleksiyalar va indekslar birinchi ishlatishda avtomatik yaratiladi.

## 4. Google OAuth sozlash

1. https://console.cloud.google.com → yangi project.
2. **APIs & Services → OAuth consent screen**: *External*, ilova nomi, email; *Test users* ga o‘z Gmail’ingizni qo‘shing.
3. **Credentials → Create Credentials → OAuth client ID → Web application**.
4. **Authorized JavaScript origins**: `http://localhost:5173` (deploydan keyin Netlify manzilingiz ham, masalan `https://sizning-sayt.netlify.app`). Redirect URI kerak emas (Google Identity Services ishlatiladi).
5. Yaratilgan **Client ID** ni ikkala joyga qo‘ying: `backend/.env → GOOGLE_CLIENT_ID` va `frontend/.env → VITE_GOOGLE_CLIENT_ID`. (Client Secret ID token tekshirish uchun shart emas.)

Oqim: brauzer Google’dan ID token oladi → `POST /api/auth/google` → backend tokenni Google orqali tekshiradi → foydalanuvchi MongoDB’ga yoziladi → access (15 daqiqa) va refresh (30 kun) JWT **HttpOnly cookie** sifatida beriladi. Refresh token har safar almashtiriladi (rotation); bazada faqat uning bcrypt xeshi saqlanadi.

## 5. AI API key olish va sozlash

Backend **Anthropic Messages API** (rasm/vision qo‘llaydi) bilan ishlaydi.

1. https://console.anthropic.com → hisob yarating → *Billing*’da balans to‘ldiring → **API Keys → Create Key**.
2. `backend/.env`: `AI_API_KEY=<kalit>` va `AI_MODEL=<model nomi>` (rasm qabul qiladigan istalgan Claude modeli; nomlar ro‘yxati: https://docs.claude.com). Modelni almashtirish uchun faqat `AI_MODEL` ni o‘zgartiring.
3. Kalit **faqat backendda** turadi, frontendga chiqmaydi.
4. Kalit kiritilmasa, AI sahifasida ogohlantirish chiqadi va so‘rovlar tushunarli xato qaytaradi — **soxta javob hech qachon berilmaydi**.

> Boshqa provayder ishlatmoqchi bo‘lsangiz, faqat `backend/src/services/ai/aiClient.js` (`callModel`) ni almashtirish kifoya.

## 6. Environment variables

`backend/.env.example` → `backend/.env`, `frontend/.env.example` → `frontend/.env` qilib nusxalang va to‘ldiring.

| Backend | Izoh |
|---|---|
| `PORT` | Server porti (5000) |
| `NODE_ENV` | `development` / `production` |
| `CLIENT_URL` | Frontend manzili (vergul bilan bir nechta) — CORS va CSRF himoyasi uchun |
| `MONGODB_URI` | Atlas ulanish satri |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | Uzun tasodifiy matnlar: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `ACCESS_EXPIRES`, `REFRESH_EXPIRES` | `15m`, `30d` (s/m/h/d) |
| `GOOGLE_CLIENT_ID` (`GOOGLE_CLIENT_SECRET`) | Google OAuth |
| `AI_API_KEY`, `AI_MODEL` | AI provayder |
| `AI_SECOND_CHECK` | `true` (default) — ikkinchi tekshiruv |
| `MAX_IMAGE_MB` | Rasm limiti (default 5) |

| Frontend | Izoh |
|---|---|
| `VITE_API_URL` | Lokal: `http://localhost:5000/api`; Netlify proksi bilan: `/api` |
| `VITE_GOOGLE_CLIENT_ID` | Google Client ID |

## 7. Ishga tushirish

Ikkita terminal:

```bash
# 1-terminal
cd backend && npm run dev        # http://localhost:5000/api/health
# 2-terminal
cd frontend && npm run dev       # http://localhost:5173
```

Production build: `cd frontend && npm run build` (natija `dist/`). Backend testlari: `cd backend && npm test`.

## 8. Deploy

### Backend → Render
1. Kodni GitHub’ga yuklang. Render → **New → Web Service** → repo’ni tanlang.
2. **Root Directory**: `backend` · **Build Command**: `npm install` · **Start Command**: `npm start`.
3. **Environment**: `.env` dagi barcha o‘zgaruvchilar, `NODE_ENV=production`, `CLIENT_URL=https://sizning-sayt.netlify.app`.
4. Atlas’da Render IP’lariga ruxsat bering (yoki `0.0.0.0/0`). Tekshirish: `https://<servis>.onrender.com/api/health`.

### Frontend → Netlify
1. Netlify → **Add new site → Import from Git**. **Base directory**: `frontend`, **Build command**: `npm run build`, **Publish directory**: `frontend/dist` (yoki base `frontend` bo‘lsa `dist`).
2. `frontend/netlify.toml` ichidagi `YOUR-RENDER-APP` ni Render servis nomingizga almashtiring.
3. **Environment variables**: `VITE_API_URL=/api` va `VITE_GOOGLE_CLIENT_ID=...`.
4. Google Console → *Authorized JavaScript origins* ga Netlify manzilini qo‘shing.

**Nega `/api` proksi?** Netlify so‘rovlarni Render’ga yo‘naltiradi, shu sababli cookie’lar "first-party" bo‘ladi va Safari/Chrome ularni bloklamaydi. Proksisiz (`VITE_API_URL=https://...onrender.com/api`) ham ishlaydi (cookie `SameSite=None; Secure`), lekin ba’zi brauzerlar uchinchi tomon cookie’larini bloklashi mumkin.
Render bepul tarifida server uxlab qoladi — birinchi so‘rov 30–60 soniya olishi mumkin.

## 9. Arxitektura

```
backend/src
  config/        env, db, tillar ro'yxati
  models/        User, Vocabulary, Homework, LearningProgress, Chat, RefreshToken
  middleware/    auth, validate (zod), upload (multer + magic-bytes), error, originGuard
  routes/        auth, vocabulary, ai, homework, progress
  controllers/   so'rov mantiqi
  services/      token, progress, ai/ (aiClient, prompts, intent, vocabularyAI, homeworkAI, chatAI)
frontend/src
  pages/ components/ context/ services/ config/ lib/
```

Har bir yozuv `userId` bilan bog‘langan va barcha so‘rovlar `{ _id, userId }` bo‘yicha filtrlanadi — boshqa foydalanuvchi ma’lumotini ko‘ra olmaydi.

### API
`POST /api/auth/google|refresh|logout` · `GET /api/auth/me` · `PUT /api/auth/settings` ·
`GET|POST /api/vocabulary` · `PUT|DELETE /api/vocabulary/:id` · `POST /api/vocabulary/bulk` · `GET /api/vocabulary/flashcards` · `POST /api/vocabulary/:id/review` ·
`POST /api/ai/chat|image|vocabulary|homework|explain|translate` · `GET /api/ai/status` · `GET|DELETE /api/ai/chat/history` ·
`GET|POST /api/homework` · `GET /api/homework/:id` · `POST /api/homework/:id/submit|retry` · `DELETE /api/homework/:id` · `GET /api/progress`

### Yangi til qo‘shish
`backend/src/config/languages.js` va `frontend/src/config/languages.js` ga bittadan yozuv qo‘shing (masalan `fr`). Lug‘at, mashq, statistika va AI konteksti tilga qarab avtomatik ajratiladi.

## 10. Muammolar

- **"Serverga ulanib bo‘lmadi"** — backend ishlayaptimi, `VITE_API_URL` to‘g‘rimi, `CLIENT_URL` frontend manziliga teng emasmi (oxirida `/` bo‘lmasin).
- **Google tugmasi chiqmaydi / 401** — `VITE_GOOGLE_CLIENT_ID`, *Authorized JavaScript origins*, test user qo‘shilganligini tekshiring.
- **MongoDB ulanmaydi** — Atlas *Network Access* IP ro‘yxati, parol belgilari.
- **AI xatosi** — `AI_API_KEY`, `AI_MODEL`, hisob balansini tekshiring; Settings sahifasida "AI holati" ko‘rinadi.
- **Rasm yuborilmaydi** — PNG/JPG/WEBP va 5 MB gacha bo‘lishi kerak (fayl turi ichki baytlar bo‘yicha ham tekshiriladi).

## 11. Ma’lum cheklovlar

- Chat tarixida rasmning o‘zi saqlanmaydi (hajm uchun) — sahifa yangilangach xabarda faqat "rasm yuborilgan" belgisi qoladi; sessiya davomida rasm ko‘rinadi.
- AI javoblari ehtimoliy: ikkinchi tekshiruv xatolarni kamaytiradi, lekin 100% kafolat bera olmaydi — muhim joylarda o‘qituvchi bilan solishtiring.
- Javob oqimli (streaming) emas: javob tayyor bo‘lgach ko‘rsatiladi.
