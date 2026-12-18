import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

interface FirebaseAppletConfig {
  projectId: string;
  apiKey: string;
  firestoreDatabaseId: string;
}

function loadFirebaseConfig(): FirebaseAppletConfig | null {
  try {
    const raw = fs.readFileSync(path.resolve(__dirname, 'firebase-applet-config.json'), 'utf8');
    return JSON.parse(raw) as FirebaseAppletConfig;
  } catch {
    return null;
  }
}

const firebaseConfig = loadFirebaseConfig();

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: 12000,
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
}

interface ChatMessageInput {
  role: 'user' | 'assistant';
  text: string;
}

interface DonationSummary {
  foodName: string;
  category: string;
  quantity: string;
  servings: number;
  locationCity: string;
  pickupWindow?: string;
  donorName?: string;
  description?: string;
  status: string;
  expiresAt: string;
}

interface RequestSummary {
  foodRequired: string;
  category: string;
  quantityRequired: string;
  peopleCount: number;
  requiredDate: string;
  status: string;
}

interface FirestoreFieldValue {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
}

async function fetchLiveDonationsFromFirestore(): Promise<DonationSummary[]> {
  if (!firebaseConfig) return [];
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${firebaseConfig.firestoreDatabaseId}/documents:runQuery?key=${firebaseConfig.apiKey}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId: 'donations' }],
            where: {
              fieldFilter: {
                field: { fieldPath: 'safetyConfirmed' },
                op: 'EQUAL',
                value: { booleanValue: true },
              },
            },
            limit: 25,
          },
        }),
      });
      if (!res.ok) return [];
      const rows = (await res.json()) as Array<{
        document?: { fields?: Record<string, FirestoreFieldValue> };
      }>;
      if (!Array.isArray(rows)) return [];
      return rows
        .filter((r) => r.document?.fields)
        .map((r) => {
          const f = r.document!.fields!;
          const str = (k: string) => f[k]?.stringValue || '';
          const num = (k: string) =>
            Number(f[k]?.integerValue ?? f[k]?.doubleValue ?? 0) || 0;
          return {
            foodName: str('foodName').slice(0, 80),
            category: str('category').slice(0, 20),
            quantity: str('quantity').slice(0, 40),
            servings: num('servings'),
            locationCity: str('locationCity').slice(0, 50),
            pickupWindow: str('pickupWindow').slice(0, 50),
            donorName: str('donorName').slice(0, 60),
            description: str('description').slice(0, 140),
            status: str('status').slice(0, 20),
            expiresAt: str('expiresAt').slice(0, 30),
          };
        })
        .filter((d) => Boolean(d.foodName));
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return [];
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.post('/api/chat', async (req, res) => {
    try {
      const {
        message,
        history = [],
        availableDonations = [],
        userRequests = [],
      } = req.body as {
        message?: string;
        history?: ChatMessageInput[];
        availableDonations?: DonationSummary[];
        userRequests?: RequestSummary[];
      };

      if (!message || typeof message !== 'string' || !message.trim()) {
        res.status(400).json({ error: 'Please enter a message.' });
        return;
      }

      if (message.length > 1500) {
        res.status(400).json({ error: 'Message is too long (max 1500 characters).' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'The AI assistant is currently unavailable because the server Gemini API key is not configured in Settings > Secrets.',
        });
        return;
      }

      // Query live Firestore donations directly from server, fallback to client context if needed
      const firestoreDonations = await fetchLiveDonationsFromFirestore();
      const sourceDonations =
        firestoreDonations.length > 0
          ? firestoreDonations
          : Array.isArray(availableDonations)
          ? availableDonations
          : [];

      const safeDonations = sourceDonations.slice(0, 20).map((d) => ({
        foodName: String(d.foodName || '').slice(0, 80),
        category: String(d.category || '').slice(0, 20),
        quantity: String(d.quantity || '').slice(0, 40),
        servings: Number(d.servings) || 0,
        locationCity: String(d.locationCity || '').slice(0, 50),
        pickupWindow: String(d.pickupWindow || '').slice(0, 50),
        donorName: String(d.donorName || '').slice(0, 60),
        status: String(d.status || '').slice(0, 20),
        expiresAt: String(d.expiresAt || '').slice(0, 30),
      }));

      const safeRequests = Array.isArray(userRequests)
        ? userRequests.slice(0, 10).map((r) => ({
            foodRequired: String(r.foodRequired || '').slice(0, 80),
            category: String(r.category || '').slice(0, 20),
            quantityRequired: String(r.quantityRequired || '').slice(0, 40),
            peopleCount: Number(r.peopleCount) || 0,
            requiredDate: String(r.requiredDate || '').slice(0, 30),
            status: String(r.status || '').slice(0, 20),
          }))
        : [];

      const safeHistory = Array.isArray(history)
        ? history.slice(-8).map((h) => ({
            role: h.role === 'assistant' ? 'Assistant' : 'User',
            text: String(h.text || '').slice(0, 600),
          }))
        : [];

      const nowIso = new Date().toISOString();
      const donationsContext =
        safeDonations.length > 0
          ? `Live FoodShare listings from Firebase Firestore (current time ${nowIso}):\n${safeDonations
              .map(
                (d) =>
                  `- ${d.foodName} | Category: ${d.category} | Qty: ${d.quantity} (serves ${d.servings}) | Area: ${d.locationCity} | Pickup: ${d.pickupWindow || 'Flexible'} | Donor: ${d.donorName || 'Verified Donor'} | Status: ${d.status} | Expires: ${d.expiresAt}`
              )
              .join('\n')}`
          : `Live FoodShare listings from Firebase Firestore (current time ${nowIso}): No donations are currently posted yet.`;

      const requestsContext =
        safeRequests.length > 0
          ? `\n\nSigned-in user's recent food requests:\n${safeRequests
              .map(
                (r) =>
                  `- ${r.foodRequired} (${r.category}, ${r.quantityRequired}, ${r.peopleCount} people, needed ${r.requiredDate}) — Status: ${r.status}`
              )
              .join('\n')}`
          : '';

      const conversationTranscript =
        safeHistory.length > 0
          ? `\n\nRecent conversation:\n${safeHistory
              .map((h) => `${h.role}: ${h.text}`)
              .join('\n')}\n\n`
          : '\n\n';

      const systemInstruction = `You are the FoodShare Assistant for "FoodShare – Share Food, Spread Happiness", a community food management and food sharing platform.
Your role:
- Answer questions immediately and accurately using the live Firebase Firestore listings and user requests provided in the prompt.
- Help donors post surplus food safely: explain preparation/expiry timestamps, temperature control (keep hot food above 60°C / cold food below 5°C), clean sealed packaging, allergen labeling, and Food Safety Confirmation.
- Help receivers browse available food listings by Veg, Non-Veg, or Vegan category, explain how to click "Request Food", and explain request statuses (Pending, Approved, Rejected, Fulfilled).
- Never invent fake food listings or share private contact details (phone numbers, emails, street addresses).
Keep replies warm, helpful, and concise (2 to 5 sentences or short bullet points).`;

      const fullInput = `${donationsContext}${requestsContext}${conversationTranscript}User: ${message.trim()}`;

      const interaction = await Promise.race([
        ai.interactions.create({
          model: 'gemini-3.5-flash-lite',
          input: fullInput,
          system_instruction: systemInstruction,
          store: false,
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('AI_TIMEOUT')), 12000)
        ),
      ]);

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({ error: 'The assistant returned an empty response. Please try again.' });
        return;
      }

      res.json({ reply });
    } catch (error: unknown) {
      console.error('Gemini /api/chat error:', error);
      const msg = error instanceof Error ? error.message : 'Unexpected server error';
      if (msg.includes('AI_TIMEOUT')) {
        res.status(504).json({
          error: 'The AI assistant took too long to respond. Please try again.',
        });
        return;
      }
      if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
        res.status(403).json({
          error: 'Unable to reach Gemini API. Please check the API key in Settings > Secrets.',
        });
        return;
      }
      if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
        res.status(429).json({
          error: 'AI assistant rate limit reached. Please wait a moment and try again.',
        });
        return;
      }
      res.status(500).json({ error: 'Unable to generate a reply right now. Please try again.' });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('/{*path}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FoodShare server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
