import type {
  JobDescription,
  JobDescriptionData,
  JobDescriptionListQuery,
  JobDescriptionSummary,
  Paginated,
} from '@resume/shared';
import { jobDescriptionRepository } from '../repositories/job-description.repository.js';
import { notFound } from '../utils/http-error.js';

const NOT_FOUND = 'Job description';

async function list(query: JobDescriptionListQuery): Promise<Paginated<JobDescriptionSummary>> {
  const { rows, total } = await jobDescriptionRepository.findMany(query);
  return { items: rows, total, limit: query.limit, offset: query.offset };
}

async function getById(id: number): Promise<JobDescription> {
  const jobDescription = await jobDescriptionRepository.findById(id);
  if (!jobDescription) throw notFound(NOT_FOUND);
  return jobDescription;
}

function create(input: JobDescriptionData): Promise<JobDescription> {
  return jobDescriptionRepository.create(input);
}

async function update(id: number, input: JobDescriptionData): Promise<JobDescription> {
  const jobDescription = await jobDescriptionRepository.update(id, input);
  if (!jobDescription) throw notFound(NOT_FOUND);
  return jobDescription;
}

async function remove(id: number): Promise<void> {
  const deleted = await jobDescriptionRepository.remove(id);
  if (!deleted) throw notFound(NOT_FOUND);
}

export const jobDescriptionService = { list, getById, create, update, remove };
