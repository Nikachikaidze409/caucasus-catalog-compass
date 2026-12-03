import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { authenticateCronRequest } from '@/integrations/supabase/cron-auth';

export const Route = createFileRoute('/api/public/jobs/process-ai')({
  server: { handlers: { POST: async ({ request }) => {
    const authFailure = await authenticateCronRequest(request);
    if (authFailure !== null) { return authFailure; }
    z.object({}).strict().parse(await request.json());
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const { processAiJobBatch } = await import('@/lib/ai-jobs.server');
    const result = await processAiJobBatch(supabaseAdmin);
    return Response.json(result);
  } } },
});
