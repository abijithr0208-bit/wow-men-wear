import { handleApiRequest } from '../server/app.mjs';

export default async function handler(req, res) {
  const url = new URL(req.url || '/', 'https://wow-men-wear.vercel.app');
  const route = url.searchParams.get('__route');
  if (route !== null) {
    url.searchParams.delete('__route');
    const qs = url.searchParams.toString();
    req.url = `/api/${route}${qs ? `?${qs}` : ''}`;
  }
  return handleApiRequest(req, res);
}
