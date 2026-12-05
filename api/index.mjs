import { handleApiRequest } from '../server/app.mjs';

export default async function handler(req, res) {
  return handleApiRequest(req, res);
}
