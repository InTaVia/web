import type { NextApiRequest, NextApiResponse } from 'next';

/**
 * Health check endpoint used by the kubernetes liveness and readiness probes.
 */
export default function handler(_request: NextApiRequest, response: NextApiResponse): void {
  response.setHeader('Cache-Control', 'no-store');
  response.status(200).json({ status: 'ok' });
}
