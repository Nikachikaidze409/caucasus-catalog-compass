import { useEffect, useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { copy } from '@/lib/store';
export const Route = createFileRoute('/reset-password')({ head: () => ({ meta: [{ title: 'პაროლის აღდგენა | CET' }, { name: 'description', content: 'CET-ის ანგარიშის პაროლის განახლება.' }, { property: 'og:title', content: 'პაროლის აღდგენა | CET' }, { property: 'og:description', content: 'CET-ის ანგარიშის პაროლის განახლება.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' }, { name: 'robots', content: 'noindex' }] }), component: ResetPassword });
function ResetPassword() {
 const text=copy.ka; const [recovery,setRecovery]=useState(false); const [busy,setBusy]=useState(false); const [feedback,setFeedback]=useState('');
 useEffect(() => { setRecovery(new URLSearchParams(window.location.hash.slice(1)).get('type') === 'recovery'); const { data }=supabase.auth.onAuthStateChange((event) => { if (event === 'PASSWORD_RECOVERY') { setRecovery(true); } }); return () => { data.subscription.unsubscribe(); }; },[]);
 async function submit(form: FormData): Promise<void> { const value=z.string().min(8).safeParse(form.get('password')); if (!value.success) { setFeedback(text.error); return; } setBusy(true); const {error}=await supabase.auth.updateUser({password:value.data}); setFeedback(error === null ? text.passwordSaved : text.error); setBusy(false); }
 return <div className="cet-container"><div className="cet-auth"><Link to="/$locale" params={{locale:'ka'}} className="cet-logo">CET</Link><h1 className="mt-8">{text.reset}</h1>{feedback.length > 0 ? <p className="cet-feedback" role="status">{feedback}</p> : null}{recovery ? <form onSubmit={(event) => { event.preventDefault(); void submit(new FormData(event.currentTarget)); }}><label className="cet-field">{text.newPassword}<input name="password" type="password" autoComplete="new-password" minLength={8} required /></label><Button type="submit" disabled={busy}>{text.save}</Button></form> : <p className="cet-detail-description">{text.resetInvalid}</p>}</div></div>;
}
