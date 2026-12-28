import type { APIRoute } from 'astro';
import data from '~/data/load-2024.json';
export const GET: APIRoute = () => new Response(JSON.stringify(data), { headers: { 'content-type': 'application/json' } });
