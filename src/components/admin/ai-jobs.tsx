import { Button } from '@/components/ui/button';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAdminI18n } from './admin-i18n';
import { Panel, buttonClass, ghostButtonClass } from './admin-shell';
import { createApprovedAiJob, estimateAiJob } from '@/lib/admin-ai-jobs.functions';
import type { AiEstimate } from '@/lib/ai-usage';

export function AiJobManager({ kind, selectedIds, locales, onStarted }: Readonly<{ kind: 'translation' | 'enrichment'; selectedIds: Array<string>; locales: Array<'ka' | 'en' | 'ru'>; onStarted: () => void }>): ReactNode {
  const { t, tx, num, status, dateTime, errorMessage } = useAdminI18n();
  const client = useQueryClient();
  const estimateFn = useServerFn(estimateAiJob);
  const createFn = useServerFn(createApprovedAiJob);
  const [estimate, setEstimate] = useState<AiEstimate | null>(null);
  useEffect(() => { setEstimate(null); }, [kind, selectedIds.join(','), locales.join(',')]);
  const jobs = useQuery({ queryKey: ['admin', 'ai-jobs'], refetchInterval: 5_000, queryFn: async () => {
    const { data, error } = await supabase.from('ai_jobs').select('*,ai_job_items(status)').order('created_at', { ascending: false }).limit(12);
    if (error !== null) { throw new Error(error.message); }
    return data;
  } });
  const refresh = async (): Promise<void> => { await client.invalidateQueries({ queryKey: ['admin'] }); };
  const calculate = useMutation({ mutationFn: () => estimateFn({ data: { kind, ids: selectedIds, locales } }), onSuccess: setEstimate });
  const create = useMutation({ mutationFn: () => createFn({ data: { kind, ids: selectedIds, locales } }), onSuccess: async () => { setEstimate(null); onStarted(); await refresh(); } });
  const control = useMutation({ mutationFn: async ({ id, action }: Readonly<{ id: string; action: 'pause' | 'resume' | 'cancel' | 'retry' }>) => { const { error } = await supabase.rpc('control_ai_job', { _job: id, _action: action }); if (error !== null) { throw new Error(error.message); } }, onSettled: refresh });
  const failure = calculate.error ?? create.error ?? control.error ?? jobs.error;
  return <Panel className="mb-4">
    <h2 className="font-semibold">{t('Durable bulk AI jobs')}</h2>
    <p className="mt-1 text-xs text-muted-foreground">{t('Only the products you selected are included. Estimate usage first, then explicitly approve the job. Each scheduled run processes at most one product; completed items are never repeated.')}</p>
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <Button type="button" variant="outline" className={ghostButtonClass} disabled={selectedIds.length === 0 || calculate.isPending} onClick={() => { calculate.mutate(); }}>{calculate.isPending ? t('Estimating…') : t('Estimate AI usage for {n} selected', { n: selectedIds.length })}</Button>
      {estimate === null ? null : <span className="text-sm">{t('Estimated: {input} input tokens · {output} output tokens · {credits} credits', { input: num(estimate.inputTokens), output: num(estimate.outputTokens), credits: num(estimate.credits, 4) })}</span>}
      <Button type="button" className={buttonClass} disabled={estimate === null || create.isPending} onClick={() => { if (window.confirm(t('Approve this AI job and its estimated usage? Only selected products will be processed.'))) { create.mutate(); } }}>{create.isPending ? t('Starting…') : t('Approve and start AI job')}</Button>
    </div>
    {create.data === undefined ? null : <p className="mt-2 text-sm text-primary">{t('AI job {id} approved for {n} products. Progress is saved after every item.', { id: create.data.id.slice(0, 8), n: num(create.data.products) })}</p>}
    {failure === null ? null : <p role="alert" className="mt-2 text-sm text-destructive">{errorMessage(failure)}</p>}
    <ul className="mt-4 grid gap-2">
      {jobs.data?.map((job) => {
        const counts = job.ai_job_items.reduce<Record<string, number>>((all, item) => ({ ...all, [item.status]: (all[item.status] ?? 0) + 1 }), {});
        const completed = counts.completed ?? 0;
        const failed = counts.failed ?? 0;
        return <li key={job.id} className="rounded-md border border-border p-3 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2"><div><span className="font-medium">{job.kind === 'translation' ? t('Translations') : t('AI enrichment')}</span> · {status(job.status)}<p className="text-xs text-muted-foreground">{job.id.slice(0, 8)} · {dateTime(job.created_at)} · {t('{done} completed · {failed} failed · {total} total', { done: num(completed), failed: num(failed), total: num(job.selected_count) })}</p></div><div className="flex flex-wrap gap-1">
            {['queued', 'running'].includes(job.status) ? <Button type="button" variant="outline" className={ghostButtonClass} onClick={() => { control.mutate({ id: job.id, action: 'pause' }); }}>{t('Pause')}</Button> : null}
            {job.status === 'paused' ? <Button type="button" variant="outline" className={ghostButtonClass} onClick={() => { control.mutate({ id: job.id, action: 'resume' }); }}>{t('Resume')}</Button> : null}
            {failed > 0 || ['paused', 'cancelled', 'completed_with_errors'].includes(job.status) ? <Button type="button" variant="outline" className={ghostButtonClass} onClick={() => { control.mutate({ id: job.id, action: 'retry' }); }}>{t('Retry unfinished')}</Button> : null}
            {!['completed', 'cancelled'].includes(job.status) ? <Button type="button" variant="outline" className={ghostButtonClass} onClick={() => { if (window.confirm(t('Cancel remaining AI work? Completed items stay saved.'))) { control.mutate({ id: job.id, action: 'cancel' }); } }}>{t('Cancel job')}</Button> : null}
          </div></div>
          <div className="mt-2 h-1.5 overflow-hidden rounded bg-muted"><div className="h-full bg-primary" style={{ width: `${Math.min(100, (completed / job.selected_count) * 100)}%` }} /></div>
          <p className="mt-1 text-xs text-muted-foreground">{t('Usage: {input} + {output} tokens · {credits} credits (actual)', { input: num(job.actual_input_tokens), output: num(job.actual_output_tokens), credits: num(job.actual_credits, 4) })}</p>
          {job.pause_reason === null ? null : <p className="mt-1 text-xs text-promotion-foreground">{tx(job.pause_reason)}</p>}
        </li>;
      })}
    </ul>
  </Panel>;
}
