import { Box, Card, Stack, Text } from '@chakra-ui/react';
import { RESUME_SYSTEM_PROMPT, RESUME_USER_PROMPT_TEMPLATE } from '@resume/shared';

const SECTIONS = [
  { label: 'System prompt', text: RESUME_SYSTEM_PROMPT },
  {
    label: 'User prompt',
    hint: '{{candidate}} is replaced by the profile fields shown on the resume, {{jobDescription}} by the text you paste.',
    text: RESUME_USER_PROMPT_TEMPLATE,
  },
];

/** Shows the exact prompt sent to OpenAI (read-only; it's defined in shared/src/ai.ts). */
export function PromptCard() {
  return (
    <Card.Root variant="outline">
      <Card.Header>
        <Card.Title>Prompt</Card.Title>
        <Card.Description>Exactly what is sent to OpenAI when you generate content.</Card.Description>
      </Card.Header>
      <Card.Body>
        <Stack gap="5">
          {SECTIONS.map((section) => (
            <Stack key={section.label} gap="1.5">
              <Text fontSize="sm" fontWeight="medium">
                {section.label}
              </Text>
              {section.hint && (
                <Text fontSize="xs" color="fg.muted">
                  {section.hint}
                </Text>
              )}
              <Box
                as="pre"
                bg="bg.subtle"
                borderWidth="1px"
                rounded="md"
                p="3"
                fontSize="xs"
                fontFamily="mono"
                whiteSpace="pre-wrap"
                wordBreak="break-word"
                maxH="72"
                overflowY="auto"
              >
                {section.text}
              </Box>
            </Stack>
          ))}
        </Stack>
      </Card.Body>
    </Card.Root>
  );
}
