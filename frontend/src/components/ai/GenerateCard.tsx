import { useState, type FormEvent } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Field,
  Heading,
  Link,
  List,
  NativeSelect,
  Stack,
  Text,
  Textarea,
  Wrap,
} from '@chakra-ui/react';
import { Link as RouterLink } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { LuSparkles } from 'react-icons/lu';
import {
  generateResumeContentSchema,
  MAX_JOB_DESCRIPTION_LENGTH,
  type GenerateResumeContentResult,
} from '@resume/shared';
import { useGenerateResumeContent, useOpenAiKeyStatus } from '../../apis/ai';
import {
  jobDescriptionKeys,
  jobDescriptionsApi,
  useJobDescriptions,
} from '../../apis/jobDescriptions';
import { useUsers } from '../../apis/users';
import { paths } from '../../routes/paths';
import { getApiFieldErrors, getErrorMessage, issuesToFieldErrors, type FieldErrors } from '../../utils/errors';

// The API caps pages at 100, which is plenty for a picker.
const OPTIONS_LIMIT = 100;

/** Picks a user and a job description, and shows the content OpenAI writes for them. */
export function GenerateCard() {
  const { data: keyStatus } = useOpenAiKeyStatus();
  const users = useUsers({ limit: OPTIONS_LIMIT, offset: 0 });
  const savedJobs = useJobDescriptions({ limit: OPTIONS_LIMIT, offset: 0 });
  const queryClient = useQueryClient();
  const generate = useGenerateResumeContent();

  const [userId, setUserId] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [savedJobId, setSavedJobId] = useState('');
  const [loadingSavedJob, setLoadingSavedJob] = useState(false);
  const [savedJobError, setSavedJobError] = useState<string | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [result, setResult] = useState<GenerateResumeContentResult | null>(null);

  /** Fills the text box with a saved job description's full text. */
  const loadSavedJob = async (value: string) => {
    setSavedJobId(value);
    setSavedJobError(null);
    const id = Number(value);
    if (!id) return;
    setLoadingSavedJob(true);
    try {
      const jd = await queryClient.fetchQuery({
        queryKey: jobDescriptionKeys.detail(id),
        queryFn: ({ signal }) => jobDescriptionsApi.get(id, signal),
      });
      setJobDescription(jd.rawText);
      setErrors(({ jobDescription: _cleared, ...rest }) => rest);
    } catch (err) {
      setSavedJobError(getErrorMessage(err));
    } finally {
      setLoadingSavedJob(false);
    }
  };

  const keyMissing = keyStatus !== undefined && !keyStatus.configured;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = generateResumeContentSchema.safeParse({
      userId: Number(userId) || 0,
      jobDescription,
    });
    if (!parsed.success) {
      setErrors(issuesToFieldErrors(parsed.error.issues));
      return;
    }
    setErrors({});
    try {
      setResult(await generate.mutateAsync(parsed.data));
    } catch (err) {
      setErrors(getApiFieldErrors(err));
    }
  };

  const generateError =
    generate.isError && Object.keys(getApiFieldErrors(generate.error)).length === 0
      ? getErrorMessage(generate.error)
      : null;

  return (
    <Card.Root variant="outline">
      <Card.Header>
        <Card.Title>Generate resume content</Card.Title>
        <Card.Description>
          Tailors the selected user’s profile to a job description using the prompt above.
        </Card.Description>
      </Card.Header>
      <Card.Body>
        <form onSubmit={handleSubmit} noValidate>
          <Stack gap="4">
            <Field.Root invalid={!!errors.userId} required>
              <Field.Label>
                User
                <Field.RequiredIndicator />
              </Field.Label>
              <NativeSelect.Root disabled={generate.isPending || users.isPending}>
                <NativeSelect.Field
                  placeholder={users.isPending ? 'Loading users…' : 'Choose a user'}
                  value={userId}
                  onChange={(e) => {
                    setUserId(e.target.value);
                    setErrors(({ userId: _cleared, ...rest }) => rest);
                  }}
                >
                  {users.data?.items.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.fullName} ({user.email})
                    </option>
                  ))}
                </NativeSelect.Field>
                <NativeSelect.Indicator />
              </NativeSelect.Root>
              <Field.ErrorText>{errors.userId}</Field.ErrorText>
            </Field.Root>

            <Field.Root invalid={!!savedJobError}>
              <Field.Label>Saved job description</Field.Label>
              <NativeSelect.Root disabled={generate.isPending || savedJobs.isPending || loadingSavedJob}>
                <NativeSelect.Field
                  placeholder={
                    savedJobs.isPending
                      ? 'Loading job descriptions…'
                      : savedJobs.data?.total
                        ? 'Choose one to fill in the text below'
                        : 'No saved job descriptions yet'
                  }
                  value={savedJobId}
                  onChange={(e) => loadSavedJob(e.target.value)}
                >
                  {savedJobs.data?.items.map((jd) => (
                    <option key={jd.id} value={jd.id}>
                      {jd.company ? `${jd.title} · ${jd.company}` : jd.title}
                    </option>
                  ))}
                </NativeSelect.Field>
                <NativeSelect.Indicator />
              </NativeSelect.Root>
              {savedJobError ? (
                <Field.ErrorText>{savedJobError}</Field.ErrorText>
              ) : (
                <Field.HelperText>
                  Optional.{' '}
                  <Link asChild variant="underline">
                    <RouterLink to={paths.jobDescriptions}>Add or edit job descriptions</RouterLink>
                  </Link>
                </Field.HelperText>
              )}
            </Field.Root>

            <Field.Root invalid={!!errors.jobDescription} required>
              <Field.Label>
                Job description
                <Field.RequiredIndicator />
              </Field.Label>
              <Textarea
                rows={8}
                placeholder="Paste the full job posting here…"
                value={jobDescription}
                maxLength={MAX_JOB_DESCRIPTION_LENGTH}
                onChange={(e) => {
                  setJobDescription(e.target.value);
                  // Edited text no longer matches the saved one.
                  setSavedJobId('');
                  setErrors(({ jobDescription: _cleared, ...rest }) => rest);
                }}
                disabled={generate.isPending || loadingSavedJob}
              />
              {errors.jobDescription ? (
                <Field.ErrorText>{errors.jobDescription}</Field.ErrorText>
              ) : (
                <Field.HelperText>
                  {jobDescription.length.toLocaleString()} / {MAX_JOB_DESCRIPTION_LENGTH.toLocaleString()}
                </Field.HelperText>
              )}
            </Field.Root>

            {keyMissing && (
              <Alert.Root status="warning" size="sm">
                <Alert.Indicator />
                <Alert.Title>Save your OpenAI API key above to generate content.</Alert.Title>
              </Alert.Root>
            )}
            {generateError && (
              <Alert.Root status="error" size="sm">
                <Alert.Indicator />
                <Alert.Title>{generateError}</Alert.Title>
              </Alert.Root>
            )}

            <Button
              type="submit"
              alignSelf="flex-start"
              loading={generate.isPending}
              loadingText="Generating…"
              disabled={keyMissing}
            >
              <LuSparkles />
              Generate
            </Button>
          </Stack>
        </form>
      </Card.Body>

      {result && (
        <Card.Footer borderTopWidth="1px" pt="6">
          <ResumeContentView result={result} />
        </Card.Footer>
      )}
    </Card.Root>
  );
}

function ResumeContentView({ result }: { result: GenerateResumeContentResult }) {
  const { content, model } = result;
  return (
    <Stack gap="6" w="full">
      <Stack gap="2">
        <Heading as="h3" size="sm">
          Summary
        </Heading>
        <Text>{content.summary}</Text>
      </Stack>

      {content.skills.length > 0 && (
        <Stack gap="2">
          <Heading as="h3" size="sm">
            Skills
          </Heading>
          <Wrap gap="2">
            {content.skills.map((skill) => (
              <Badge key={skill} variant="subtle">
                {skill}
              </Badge>
            ))}
          </Wrap>
        </Stack>
      )}

      {content.experiences.length > 0 && (
        <Stack gap="4">
          <Heading as="h3" size="sm">
            Experience
          </Heading>
          {content.experiences.map((exp, i) => (
            <Stack key={i} gap="1">
              <Text fontWeight="medium">
                {exp.roleTitle}
                <Text as="span" color="fg.muted" fontWeight="normal">
                  {' '}
                  · {exp.companyName}
                </Text>
              </Text>
              <List.Root ps="5" gap="1">
                {exp.highlights.map((h, j) => (
                  <List.Item key={j}>{h}</List.Item>
                ))}
              </List.Root>
            </Stack>
          ))}
        </Stack>
      )}

      <Text fontSize="xs" color="fg.subtle">
        Generated with {model}. Review before using — the model can make mistakes.
      </Text>
    </Stack>
  );
}
