import { Router } from 'express';
import { aiController } from '../controllers/ai.controller.js';

export const aiRouter = Router();

aiRouter.get('/key', aiController.getKey);
aiRouter.put('/key', aiController.saveKey);
aiRouter.delete('/key', aiController.clearKey);
aiRouter.post('/resume-content', aiController.generateResumeContent);
