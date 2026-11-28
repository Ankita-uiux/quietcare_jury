# Quietcare

Medicines for your parent, set up once. Quietcare reads the prescription with AI, helps you pack pouches with printed Marathi labels, and calls your parent at every meal.

## Run on Vercel (no coding)
1. Import this repo at vercel.com → New Project.
2. Settings → Environment Variables → add `GEMINI_API_KEY` (free key from aistudio.google.com).
3. Deploy. Open the link on your phone, "Add to Home screen".

Optional for real phone calls + WhatsApp alerts: add the Twilio variables from `.env.example`.

Data stays on the phone (browser storage). Prototype only — not for real patient use.
