import { useState } from 'react';
import type { ReactElement } from 'react';
import { useSuspenseQuery, queryOptions } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { getProfile, updateProfile, profileSchema } from '@/lib/profile.functions';
import { copy } from '@/lib/store';
import type { Locale } from '@/lib/store';

export const profileOptions = queryOptions({ queryKey: ['cet-profile'], queryFn: () => getProfile() });
export function AccountPage({ locale }: { locale: Locale }): ReactElement {
  const { data, refetch } = useSuspenseQuery(profileOptions); const text = copy[locale]; const update = useServerFn(updateProfile); const navigate = useNavigate(); const [busy,setBusy] = useState(false); const [feedback,setFeedback] = useState('');
  async function submit(form: FormData): Promise<void> { setBusy(true); try { await update({ data: profileSchema.parse(Object.fromEntries(form)) }); await refetch(); setFeedback(text.saved); } catch { setFeedback(text.error); } finally { setBusy(false); } }
  async function logout(): Promise<void> { const { error } = await supabase.auth.signOut(); if (error === null) { void navigate({ to: '/$locale/auth', params: { locale } }); } else { setFeedback(text.error); } }
  return <div className="cet-container"><div className="cet-auth"><div className="flex items-center justify-between"><h1>{text.profile}</h1><Button variant="ghost" size="icon" onClick={() => { void logout(); }} aria-label={text.logout} title={text.logout}><LogOut /></Button></div>{feedback.length > 0 ? <p className="cet-feedback" role="status">{feedback}</p> : null}<form onSubmit={(event) => { event.preventDefault(); void submit(new FormData(event.currentTarget)); }}><div className="cet-form-row"><label className="cet-field">{text.firstName}<input name="first_name" defaultValue={data.first_name} required /></label><label className="cet-field">{text.lastName}<input name="last_name" defaultValue={data.last_name} required /></label></div><label className="cet-field">{text.phone}<input name="phone" type="tel" defaultValue={data.phone} required minLength={5} /></label><label className="cet-field">{text.address}<input name="address" defaultValue={data.address} /></label>{data.account_type === 'company' ? <><label className="cet-field">{text.companyName}<input name="company_name" defaultValue={data.company_name} required /></label><label className="cet-field">{text.companyId}<input name="company_id" defaultValue={data.company_id} required /></label></> : <><input type="hidden" name="company_name" value="" /><input type="hidden" name="company_id" value="" /></>}<Button type="submit" disabled={busy}>{busy ? '…' : text.save}</Button></form><h2 className="mt-10 text-lg font-semibold">{text.orders}</h2><p className="cet-detail-description">{text.orderLater}</p></div></div>;
}
