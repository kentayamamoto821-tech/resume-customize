import type { Request, Response } from 'express';
import type { HealthResponse } from '../../shared/index.js';
import { isDatabaseReachable } from '../config/db.js';

async function check(_req: Request, res: Response) {
  const db = await isDatabaseReachable();
  const body: HealthResponse = {
    status: db ? 'ok' : 'degraded',
    db,
    time: new Date().toISOString(),
  };
  res.status(db ? 200 : 503).json(body);
}

export const healthController = { check };
