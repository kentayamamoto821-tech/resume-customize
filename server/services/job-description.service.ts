import type {
  JobDescription,
  JobDescriptionData,
  JobDescriptionListQuery,
  JobDescriptionSummary,
  Paginated,
} from '../../shared/index.js';
import { jobDescriptionModel } from '../models/job-description.model.js';
import { notFound } from '../utils/http-error.js';

const NOT_FOUND = 'Job description';

async function list(query: JobDescriptionListQuery): Promise<Paginated<JobDescriptionSummary>> {
  const { rows, total } = await jobDescriptionModel.findMany(query);
  return { items: rows, total, limit: query.limit, offset: query.offset };
}

async function getById(id: number): Promise<JobDescription> {
  const jobDescription = await jobDescriptionModel.findById(id);
  if (!jobDescription) throw notFound(NOT_FOUND);
  return jobDescription;
}

function create(input: JobDescriptionData): Promise<JobDescription> {
  return jobDescriptionModel.create(input);
}

async function update(id: number, input: JobDescriptionData): Promise<JobDescription> {
  const jobDescription = await jobDescriptionModel.update(id, input);
  if (!jobDescription) throw notFound(NOT_FOUND);
  return jobDescription;
}

async function remove(id: number): Promise<void> {
  const deleted = await jobDescriptionModel.remove(id);
  if (!deleted) throw notFound(NOT_FOUND);
}

export const jobDescriptionService = { list, getById, create, update, remove };
