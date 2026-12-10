import { useEffect, useState } from 'react';
import { Button, Container, Stack } from '@chakra-ui/react';
import { LuBriefcase, LuPlus, LuTriangleAlert } from 'react-icons/lu';
import type { JobDescriptionSummary } from '@resume/shared';
import { useDeleteJobDescription, useJobDescriptions } from '../apis/jobDescriptions';
import { JobDescriptionFormDialog } from '../components/jobDescriptions/JobDescriptionFormDialog';
import { JobDescriptionTable } from '../components/jobDescriptions/JobDescriptionTable';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { PageHeader } from '../components/ui/PageHeader';
import { Pagination } from '../components/ui/Pagination';
import { SearchInput } from '../components/ui/SearchInput';
import { StateMessage } from '../components/ui/StateMessage';
import { toaster } from '../components/ui/toaster';
import { getErrorMessage } from '../utils/errors';
import { useDebouncedValue } from '../utils/useDebouncedValue';

const PAGE_SIZE = 10;

export function JobDescriptionsPage() {
  const [search, setSearch] = useState('');
  const [offset, setOffset] = useState(0);
  const q = useDebouncedValue(search.trim(), 300);

  const { data, isPending, isError, error, refetch } = useJobDescriptions({
    limit: PAGE_SIZE,
    offset,
    q,
  });

  const [form, setForm] = useState<{ open: boolean; editId: number | null }>({
    open: false,
    editId: null,
  });
  const [pendingDelete, setPendingDelete] = useState<JobDescriptionSummary | null>(null);
  const deleteJobDescription = useDeleteJobDescription();

  // Go back a page if the current one became empty (e.g. after deleting its last row).
  useEffect(() => {
    if (data && data.items.length === 0 && offset > 0) {
      setOffset(Math.max(0, offset - PAGE_SIZE));
    }
  }, [data, offset]);

  const handleSearch = (value: string) => {
    setSearch(value);
    setOffset(0);
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    try {
      await deleteJobDescription.mutateAsync(pendingDelete.id);
      toaster.success({ title: 'Job description deleted', description: pendingDelete.title });
      setPendingDelete(null);
    } catch (err) {
      toaster.error({ title: 'Could not delete job description', description: getErrorMessage(err) });
    }
  };

  const addButton = (
    <Button size="sm" onClick={() => setForm({ open: true, editId: null })}>
      <LuPlus />
      Add job description
    </Button>
  );

  const renderContent = () => {
    if (isError) {
      return (
        <StateMessage
          icon={<LuTriangleAlert />}
          title="Couldn’t load job descriptions"
          description={getErrorMessage(error)}
          action={
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              Try again
            </Button>
          }
        />
      );
    }
    if (!isPending && data.total === 0) {
      return q ? (
        <StateMessage
          icon={<LuBriefcase />}
          title="No matching job descriptions"
          description={`Nothing matches “${q}”. Try a different title, company or keyword.`}
        />
      ) : (
        <StateMessage
          icon={<LuBriefcase />}
          title="No job descriptions yet"
          description="Paste a job posting you’re targeting, then tailor a resume to it on the AI page."
          action={addButton}
        />
      );
    }
    return (
      <Stack gap="4">
        <JobDescriptionTable
          items={data?.items ?? []}
          loading={isPending}
          onEdit={(item) => setForm({ open: true, editId: item.id })}
          onDelete={setPendingDelete}
        />
        {data && (
          <Pagination
            total={data.total}
            limit={PAGE_SIZE}
            offset={offset}
            onOffsetChange={setOffset}
            itemLabel="job descriptions"
          />
        )}
      </Stack>
    );
  };

  return (
    <Container maxW="5xl" py={{ base: '10', md: '14' }}>
      <Stack gap="8">
        <PageHeader
          title="Job descriptions"
          description="The job postings you’re targeting. Resumes are tailored to their text."
          actions={addButton}
        />
        <SearchInput
          value={search}
          onValueChange={handleSearch}
          placeholder="Search by title, company or keyword"
          label="Search job descriptions"
        />
        {renderContent()}
      </Stack>

      <JobDescriptionFormDialog
        open={form.open}
        editId={form.editId}
        onOpenChange={(open) => setForm((prev) => ({ ...prev, open }))}
      />

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => !open && !deleteJobDescription.isPending && setPendingDelete(null)}
        title="Delete job description?"
        description={
          <>
            <strong>{pendingDelete?.title}</strong> will be permanently deleted.
          </>
        }
        confirmLabel="Delete"
        destructive
        loading={deleteJobDescription.isPending}
        onConfirm={confirmDelete}
      />
    </Container>
  );
}
