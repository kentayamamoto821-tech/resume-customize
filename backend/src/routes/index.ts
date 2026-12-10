import { Router } from 'express';
import { aiRouter } from './ai.routes.js';
import { documentRouter } from './document.routes.js';
import { healthRouter } from './health.routes.js';
import { jobDescriptionRouter } from './job-description.routes.js';
import { userRouter } from './user.routes.js';

export const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/users', userRouter);
apiRouter.use('/documents', documentRouter);
apiRouter.use('/job-descriptions', jobDescriptionRouter);
apiRouter.use('/ai', aiRouter);
