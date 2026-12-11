import { Container, Stack } from '@chakra-ui/react';
import { ApiKeyCard } from '../components/ai/ApiKeyCard';
import { GenerateCard } from '../components/ai/GenerateCard';
import { PromptCard } from '../components/ai/PromptCard';
import { PageHeader } from '../components/ui/PageHeader';

export function AiPage() {
  return (
    <Container maxW="5xl" py={{ base: '10', md: '14' }}>
      <Stack gap="8">
        <PageHeader
          title="AI resume content"
          description="Use your OpenAI API key to tailor a profile to a job description."
        />
        <ApiKeyCard />
        <PromptCard />
        <GenerateCard />
      </Stack>
    </Container>
  );
}
