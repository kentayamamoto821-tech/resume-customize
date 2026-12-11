import type { Request, Response } from 'express';
import { generateResumeContentSchema, openAiKeyInputSchema } from '../../shared/index.js';
import { aiService } from '../services/ai.service.js';

function getKey(_req: Request, res: Response) {
  res.json(aiService.getKeyStatus());
}

async function saveKey(req: Request, res: Response) {
  const { apiKey } = openAiKeyInputSchema.parse(req.body);
  res.json(await aiService.saveKey(apiKey));
}

function clearKey(_req: Request, res: Response) {
  aiService.clearKey();
  res.status(204).end();
}

async function generateResumeContent(req: Request, res: Response) {
  const input = generateResumeContentSchema.parse(req.body);
  res.json(await aiService.generateResumeContent(input));
}

export const aiController = { getKey, saveKey, clearKey, generateResumeContent };
