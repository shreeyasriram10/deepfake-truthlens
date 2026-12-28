import { json } from './_lib/http.js';

/** Reports which optional services are configured. Never returns values. */
export function GET() {
  const e = process.env;
  return json({
    status: 'ok',
    time: new Date().toISOString(),
    services: {
      reportSeals: !!e.REPORT_SIGNING_SECRET,
      accounts: !!(e.VITE_SUPABASE_URL && e.VITE_SUPABASE_ANON_KEY),
      copilot: !!(e.AI_GATEWAY_API_KEY && e.VITE_SUPABASE_URL && e.VITE_SUPABASE_ANON_KEY),
      newsFeed: true,
    },
  });
}
