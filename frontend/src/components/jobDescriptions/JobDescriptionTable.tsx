import { HStack, IconButton, Link, Skeleton, Table, Text } from '@chakra-ui/react';
import { LuExternalLink, LuPencil, LuTrash2 } from 'react-icons/lu';
import type { JobDescriptionSummary } from '@resume/shared';
import { displayUrl, formatDate, isSafeHttpUrl } from '../../utils/format';

interface JobDescriptionTableProps {
  items: JobDescriptionSummary[];
  loading?: boolean;
  onEdit: (item: JobDescriptionSummary) => void;
  onDelete: (item: JobDescriptionSummary) => void;
}

// On small screens only the title (with company and excerpt beneath it) and the actions are shown.
const COLUMNS = [
  { label: 'Job' },
  { label: 'Company', hideBelow: 'md' },
  { label: 'Source', hideBelow: 'lg' },
  { label: 'Updated', hideBelow: 'lg' },
] as const;
const SKELETON_ROWS = 5;

export function JobDescriptionTable({ items, loading = false, onEdit, onDelete }: JobDescriptionTableProps) {
  return (
    <Table.ScrollArea borderWidth="1px" rounded="lg">
      <Table.Root size="sm" variant="line" interactive={!loading}>
        <Table.Header>
          <Table.Row bg="bg.subtle">
            {COLUMNS.map((col) => (
              <Table.ColumnHeader
                key={col.label}
                color="fg.muted"
                fontWeight="medium"
                py="3"
                hideBelow={'hideBelow' in col ? col.hideBelow : undefined}
              >
                {col.label}
              </Table.ColumnHeader>
            ))}
            <Table.ColumnHeader w="1">
              <Text srOnly>Actions</Text>
            </Table.ColumnHeader>
          </Table.Row>
        </Table.Header>

        <Table.Body>
          {loading
            ? Array.from({ length: SKELETON_ROWS }, (_, i) => <SkeletonRow key={i} />)
            : items.map((item) => (
                <Row key={item.id} item={item} onEdit={onEdit} onDelete={onDelete} />
              ))}
        </Table.Body>
      </Table.Root>
    </Table.ScrollArea>
  );
}

interface RowProps {
  item: JobDescriptionSummary;
  onEdit: (item: JobDescriptionSummary) => void;
  onDelete: (item: JobDescriptionSummary) => void;
}

function Row({ item, onEdit, onDelete }: RowProps) {
  return (
    <Table.Row>
      <Table.Cell py="3" maxW="md">
        <Text fontWeight="medium">{item.title}</Text>
        {item.company && (
          <Text color="fg.muted" fontSize="xs" hideFrom="md">
            {item.company}
          </Text>
        )}
        <Text color="fg.subtle" fontSize="xs" lineClamp={2}>
          {item.excerpt}
          {item.textLength > item.excerpt.length && '…'}
        </Text>
      </Table.Cell>
      <Table.Cell color="fg.muted" hideBelow="md">
        {item.company ?? <Text as="span" color="fg.subtle">—</Text>}
      </Table.Cell>
      <Table.Cell hideBelow="lg">
        {isSafeHttpUrl(item.sourceUrl) ? (
          <Link
            href={item.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            color="fg.muted"
            fontSize="sm"
            maxW="48"
            truncate
          >
            {displayUrl(item.sourceUrl)}
            <LuExternalLink />
          </Link>
        ) : (
          <Text color="fg.subtle">—</Text>
        )}
      </Table.Cell>
      <Table.Cell color="fg.muted" whiteSpace="nowrap" hideBelow="lg">
        {formatDate(item.updatedAt)}
      </Table.Cell>
      <Table.Cell>
        <HStack gap="0" justify="flex-end">
          <IconButton
            aria-label={`Edit ${item.title}`}
            variant="ghost"
            size="sm"
            onClick={() => onEdit(item)}
          >
            <LuPencil />
          </IconButton>
          <IconButton
            aria-label={`Delete ${item.title}`}
            variant="ghost"
            size="sm"
            colorPalette="red"
            onClick={() => onDelete(item)}
          >
            <LuTrash2 />
          </IconButton>
        </HStack>
      </Table.Cell>
    </Table.Row>
  );
}

function SkeletonRow() {
  return (
    <Table.Row>
      {COLUMNS.map((col) => (
        <Table.Cell key={col.label} py="3.5" hideBelow={'hideBelow' in col ? col.hideBelow : undefined}>
          <Skeleton h="3.5" w="24" />
        </Table.Cell>
      ))}
      <Table.Cell />
    </Table.Row>
  );
}
