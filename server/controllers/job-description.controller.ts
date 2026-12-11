import type { Request, Response } from 'express';
import {
  idParamSchema,
  jobDescriptionInputSchema,
  jobDescriptionListQuerySchema,
} from '../../shared/index.js';
import { jobDescriptionService } from '../services/job-description.service.js';

async function list(req: Request, res: Response) {
  const query = jobDescriptionListQuerySchema.parse(req.query);
  res.json(await jobDescriptionService.list(query));
}

async function getById(req: Request, res: Response) {
  res.json(await jobDescriptionService.getById(idParamSchema.parse(req.params.id)));
}

async function create(req: Request, res: Response) {
  const input = jobDescriptionInputSchema.parse(req.body);
  res.status(201).json(await jobDescriptionService.create(input));
}

async function update(req: Request, res: Response) {
  const id = idParamSchema.parse(req.params.id);
  const input = jobDescriptionInputSchema.parse(req.body);
  res.json(await jobDescriptionService.update(id, input));
}

async function remove(req: Request, res: Response) {
  await jobDescriptionService.remove(idParamSchema.parse(req.params.id));
  res.status(204).end();
}

export const jobDescriptionController = { list, getById, create, update, remove };
