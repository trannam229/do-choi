// On Vercel: /api/players. TURSO_DATABASE_URL and TURSO_AUTH_TOKEN come from the Turso integration.
import { players } from '../_db.mjs';
const api = players({ url: process.env.TURSO_DATABASE_URL, authToken: process.env.TURSO_AUTH_TOKEN, secure: true });
export { api as GET, api as POST, api as PUT, api as DELETE };
