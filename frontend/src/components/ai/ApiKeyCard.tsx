import { useState, type FormEvent } from 'react';
import { Badge, Button, Card, Field, HStack, Input, Skeleton, Stack, Text } from '@chakra-ui/react';
import { LuKeyRound, LuTrash2 } from 'react-icons/lu';
import { openAiKeyInputSchema } from '@resume/shared';
import { useClearOpenAiKey, useOpenAiKeyStatus, useSaveOpenAiKey } from '../../apis/ai';
import { getApiFieldErrors, getErrorMessage } from '../../utils/errors';
import { toaster } from '../ui/toaster';

const timeFormatter = new Intl.DateTimeFormat(undefined, { timeStyle: 'short' });

/** Enter, replace or forget the OpenAI API key the server keeps temporarily. */
export function ApiKeyCard() {
  const { data: status, isPending } = useOpenAiKeyStatus();
  const saveKey = useSaveOpenAiKey();
  const clearKey = useClearOpenAiKey();
  const [apiKey, setApiKey] = useState('');
  const [error, setError] = useState<string>();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = openAiKeyInputSchema.safeParse({ apiKey });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message);
      return;
    }
    try {
      await saveKey.mutateAsync(parsed.data.apiKey);
      setApiKey('');
      toaster.success({ title: 'API key saved', description: 'It is kept in server memory only.' });
    } catch (err) {
      setError(getApiFieldErrors(err).apiKey ?? getErrorMessage(err));
    }
  };

  const handleClear = async () => {
    try {
      await clearKey.mutateAsync();
      toaster.success({ title: 'API key removed' });
    } catch (err) {
      toaster.error({ title: 'Could not remove the key', description: getErrorMessage(err) });
    }
  };

  return (
    <Card.Root variant="outline">
      <Card.Header>
        <HStack justify="space-between" align="flex-start" gap="4">
          <Stack gap="1">
            <Card.Title>OpenAI API key</Card.Title>
            <Card.Description>
              Saved temporarily in the server’s memory, never in the database. It is forgotten when it
              expires or the server restarts.
            </Card.Description>
          </Stack>
          <Skeleton loading={isPending} flexShrink="0">
            {status?.configured ? (
              <Badge colorPalette="green">Saved</Badge>
            ) : (
              <Badge colorPalette="gray">Not set</Badge>
            )}
          </Skeleton>
        </HStack>
      </Card.Header>
      <Card.Body>
        <Stack gap="4">
          {status?.configured && (
            <HStack justify="space-between" borderWidth="1px" rounded="md" px="3" py="2" gap="4">
              <Text fontSize="sm">
                <Text as="span" fontFamily="mono">
                  {status.maskedKey}
                </Text>
                {status.expiresAt && (
                  <Text as="span" color="fg.muted">
                    {' '}
                    · expires at {timeFormatter.format(new Date(status.expiresAt))}
                  </Text>
                )}
              </Text>
              <Button
                size="xs"
                variant="ghost"
                colorPalette="red"
                onClick={handleClear}
                loading={clearKey.isPending}
              >
                <LuTrash2 />
                Remove
              </Button>
            </HStack>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <HStack align="flex-start" gap="2">
              <Field.Root invalid={!!error} flex="1">
                <Field.Label srOnly>OpenAI API key</Field.Label>
                <Input
                  type="password"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder={status?.configured ? 'Replace with a new key (sk-…)' : 'sk-…'}
                  value={apiKey}
                  onChange={(e) => {
                    setApiKey(e.target.value);
                    setError(undefined);
                  }}
                  disabled={saveKey.isPending}
                />
                <Field.ErrorText>{error}</Field.ErrorText>
              </Field.Root>
              <Button type="submit" loading={saveKey.isPending} loadingText="Checking…">
                <LuKeyRound />
                Save key
              </Button>
            </HStack>
          </form>
        </Stack>
      </Card.Body>
    </Card.Root>
  );
}
