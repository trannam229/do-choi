// On Vercel: /api/players. The two KV_ variables come from the Upstash store connected to the project. It is shared with another game, so every key starts with "dochoi".
import { players, redis } from '../_db.mjs';
const env = process.env.VERCEL_ENV ?? 'dev', api = players(redis({ url: process.env.KV_REST_API_URL, token: process.env.KV_REST_API_TOKEN, prefix: env === 'production' ? 'dochoi' : `dochoi-${env}` }), true); // previews never touch real players
export { api as GET, api as POST, api as PUT, api as DELETE };
