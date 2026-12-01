import { useState } from 'react';
import type { ReactElement } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { copy } from '@/lib/store';
import type { Locale } from '@/lib/store';

const credentialsSchema = z.object({ email: z.email(), password: z.string().min(8) });
export function AuthPage({ locale }: { locale: Locale }): ReactElement {
  const text = copy[locale]; const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');
  const [company, setCompany] = useState(false); const [busy, setBusy] = useState(false); const [feedback, setFeedback] = useState('');
  async function submit(form: FormData): Promise<void> {
    setBusy(true); setFeedback('');
    const email = z.email().safeParse(form.get('email'));
    if (!email.success) { setFeedback(text.error); setBusy(false); return; }
    try {
      if (mode === 'reset') { const { error } = await supabase.auth.resetPasswordForEmail(email.data, { redirectTo: `${window.location.origin}/reset-password` }); if (error !== null) { throw new Error(text.error); } setFeedback(text.resetSent); return; }
      const credentials = credentialsSchema.safeParse({ email: email.data, password: form.get('password') });
      if (!credentials.success) { setFeedback(text.error); return; }
      if (mode === 'register') {
        const fields = z.object({ first_name: z.string().min(1), last_name: z.string().min(1), phone: z.string().min(5), company_name: z.string(), company_id: z.string(), address: z.string() }).parse({ first_name: form.get('first_name'), last_name: form.get('last_name'), phone: form.get('phone'), company_name: form.get('company_name') ?? '', company_id: form.get('company_id') ?? '', address: form.get('address') ?? '' });
        const { error } = await supabase.auth.signUp({ ...credentials.data, options: { emailRedirectTo: `${window.location.origin}/${locale}/auth`, data: { ...fields, account_type: company ? 'company' : 'individual' } } });
        if (error !== null) { throw new Error(text.error); } setFeedback(text.confirm);
      } else {
        const { error } = await supabase.auth.signInWithPassword(credentials.data); if (error !== null) { throw new Error(text.error); }
        void navigate({ to: '/$locale/account', params: { locale } });
      }
    } catch { setFeedback(text.error); } finally { setBusy(false); }
  }
  return <div className="cet-container"><div className="cet-auth"><div className="cet-auth-tabs"><Button variant={mode === 'login' ? 'default' : 'outline'} onClick={() => { setMode('login'); setFeedback(''); }}>{text.login}</Button><Button variant={mode === 'register' ? 'default' : 'outline'} onClick={() => { setMode('register'); setFeedback(''); }}>{text.register}</Button></div><h1>{mode === 'register' ? text.register : mode === 'reset' ? text.reset : text.login}</h1>{feedback.length > 0 ? <div className="cet-feedback" role="status">{feedback}</div> : null}<form onSubmit={(event) => { event.preventDefault(); void submit(new FormData(event.currentTarget)); }}>
    {mode === 'register' ? <><div className="cet-auth-tabs"><Button type="button" variant={company ? 'outline' : 'default'} onClick={() => { setCompany(false); }}>{text.individual}</Button><Button type="button" variant={company ? 'default' : 'outline'} onClick={() => { setCompany(true); }}>{text.company}</Button></div><div className="cet-form-row"><label className="cet-field">{text.firstName}<input name="first_name" autoComplete="given-name" required /></label><label className="cet-field">{text.lastName}<input name="last_name" autoComplete="family-name" required /></label></div><label className="cet-field">{text.phone}<input name="phone" type="tel" autoComplete="tel" required minLength={5} /></label>{company ? <><label className="cet-field">{text.companyName}<input name="company_name" required /></label><label className="cet-field">{text.companyId}<input name="company_id" required /></label><label className="cet-field">{text.address}<input name="address" required autoComplete="street-address" /></label></> : null}</> : null}
    <label className="cet-field">{text.email}<input name="email" type="email" autoComplete="email" required /></label>{mode === 'reset' ? null : <label className="cet-field">{text.password}<input name="password" type="password" minLength={8} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} required /></label>}<Button type="submit" className="w-full" size="lg" disabled={busy}>{busy ? '…' : mode === 'register' ? text.register : mode === 'reset' ? text.reset : text.login}</Button>
    {mode === 'login' ? <Button type="button" variant="link" className="mt-3 px-0" onClick={() => { setMode('reset'); setFeedback(''); }}>{text.forgot}</Button> : null}
  </form></div></div>;
}
