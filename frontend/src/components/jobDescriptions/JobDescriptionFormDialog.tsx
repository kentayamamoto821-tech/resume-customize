import { useEffect, useState } from 'react';
import { Alert, Field, Skeleton, Stack, Textarea } from '@chakra-ui/react';
import {
  jobDescriptionInputSchema,
  MAX_JOB_DESCRIPTION_LENGTH,
  type JobDescription,
} from '@resume/shared';
import {
  useCreateJobDescription,
  useJobDescription,
  useUpdateJobDescription,
} from '../../apis/jobDescriptions';
import {
  getApiFieldErrors,
  getErrorMessage,
  issuesToFieldErrors,
  type FieldErrors,
} from '../../utils/errors';
import { FormDialog } from '../ui/FormDialog';
import { FormField } from '../ui/FormField';
import { toaster } from '../ui/toaster';

interface JobDescriptionFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The job description to edit, or null to add a new one. */
  editId: number | null;
}

type FormValues = {
  title: string;
  company: string;
  sourceUrl: string;
  rawText: string;
};

function toFormValues(jd: JobDescription | undefined): FormValues {
  return {
    title: jd?.title ?? '',
    company: jd?.company ?? '',
    sourceUrl: jd?.sourceUrl ?? '',
    rawText: jd?.rawText ?? '',
  };
}

export function JobDescriptionFormDialog({ open, onOpenChange, editId }: JobDescriptionFormDialogProps) {
  const isEdit = editId !== null;
  // The list only carries an excerpt, so the full text is loaded for editing.
  const existing = useJobDescription(open ? editId : null);

  const [values, setValues] = useState<FormValues>(() => toFormValues(undefined));
  const [errors, setErrors] = useState<FieldErrors>({});

  const create = useCreateJobDescription();
  const update = useUpdateJobDescription();
  const submitting = create.isPending || update.isPending;
  const loading = isEdit && existing.isPending;

  // Start from a clean form each time the dialog opens (or the loaded record arrives).
  useEffect(() => {
    if (open) {
      setValues(toFormValues(isEdit ? existing.data : undefined));
      setErrors({});
    }
  }, [open, isEdit, existing.data]);

  const setField = (name: keyof FormValues, value: string) => {
    setValues((prev) => ({ ...prev, [name]: value }));
    setErrors(({ [name]: _cleared, ...rest }) => rest);
  };

  const handleSubmit = async () => {
    if (loading) return;
    const parsed = jobDescriptionInputSchema.safeParse({
      ...values,
      company: values.company.trim() || null,
      sourceUrl: values.sourceUrl.trim() || null,
    });
    if (!parsed.success) {
      setErrors(issuesToFieldErrors(parsed.error.issues));
      return;
    }

    try {
      if (isEdit) {
        await update.mutateAsync({ id: editId, input: parsed.data });
        toaster.success({ title: 'Job description updated' });
      } else {
        await create.mutateAsync(parsed.data);
        toaster.success({ title: 'Job description saved' });
      }
      onOpenChange(false);
    } catch (err) {
      const fieldErrors = getApiFieldErrors(err);
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
      } else {
        toaster.error({ title: 'Could not save job description', description: getErrorMessage(err) });
      }
    }
  };

  const disabled = submitting || loading;

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      size="lg"
      title={isEdit ? 'Edit job description' : 'Add job description'}
      description="Paste the posting you’re targeting. Its text is what the AI tailors the resume to."
      submitLabel={isEdit ? 'Save changes' : 'Save job description'}
      submitting={submitting}
      onSubmit={handleSubmit}
    >
      {isEdit && existing.isError ? (
        <Alert.Root status="error" size="sm">
          <Alert.Indicator />
          <Alert.Title>{getErrorMessage(existing.error)}</Alert.Title>
        </Alert.Root>
      ) : (
        <Stack gap="4">
          <FormField
            label="Job title"
            required
            placeholder="Senior Frontend Engineer"
            value={values.title}
            onValueChange={(v) => setField('title', v)}
            error={errors.title}
            disabled={disabled}
          />
          <FormField
            label="Company"
            placeholder="Acme Corp"
            helperText="Optional"
            autoComplete="organization"
            value={values.company}
            onValueChange={(v) => setField('company', v)}
            error={errors.company}
            disabled={disabled}
          />
          <FormField
            label="Posting URL"
            type="url"
            placeholder="https://…"
            helperText="Optional: where the posting was found"
            value={values.sourceUrl}
            onValueChange={(v) => setField('sourceUrl', v)}
            error={errors.sourceUrl}
            disabled={disabled}
          />
          <Field.Root invalid={!!errors.rawText} required>
            <Field.Label>
              Job description
              <Field.RequiredIndicator />
            </Field.Label>
            {loading ? (
              <Skeleton h="48" w="full" rounded="md" />
            ) : (
              <Textarea
                rows={12}
                placeholder="Paste the full job posting here: responsibilities, requirements, nice-to-haves…"
                value={values.rawText}
                maxLength={MAX_JOB_DESCRIPTION_LENGTH}
                onChange={(e) => setField('rawText', e.target.value)}
                disabled={disabled}
              />
            )}
            {errors.rawText ? (
              <Field.ErrorText>{errors.rawText}</Field.ErrorText>
            ) : (
              <Field.HelperText>
                {values.rawText.length.toLocaleString()} /{' '}
                {MAX_JOB_DESCRIPTION_LENGTH.toLocaleString()} characters
              </Field.HelperText>
            )}
          </Field.Root>
        </Stack>
      )}
    </FormDialog>
  );
}
