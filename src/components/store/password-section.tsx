import { z } from "zod";
import { useState } from "react";
import type { ReactElement } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import type { Locale } from "@/lib/store";

const passwordCopy = {
  ka: {
    title: "პაროლის შეცვლა",
    current: "მიმდინარე პაროლი",
    next: "ახალი პაროლი",
    confirm: "გაიმეორეთ ახალი პაროლი",
    save: "პაროლის შეცვლა",
    short: "პაროლი უნდა შეიცავდეს მინიმუმ 8 სიმბოლოს.",
    mismatch: "ახალი პაროლები არ ემთხვევა.",
    done: "პაროლი წარმატებით შეიცვალა.",
    failed: "პაროლის შეცვლა ვერ მოხერხდა. შეამოწმეთ მიმდინარე პაროლი.",
    weak: "პაროლი ძალიან სუსტია. აირჩიეთ უფრო რთული პაროლი.",
    same: "ახალი პაროლი მიმდინარე პაროლის იდენტურია.",
    wrongCurrent: "მიმდინარე პაროლი არასწორია.",
  },
  en: {
    title: "Change password",
    current: "Current password",
    next: "New password",
    confirm: "Repeat new password",
    save: "Change password",
    short: "Password must be at least 8 characters.",
    mismatch: "New passwords do not match.",
    done: "Password changed successfully.",
    failed: "Could not change the password. Check your current password.",
    weak: "Password is too weak. Choose a stronger one.",
    same: "The new password must differ from the current one.",
    wrongCurrent: "The current password is incorrect.",
  },
  ru: {
    title: "Смена пароля",
    current: "Текущий пароль",
    next: "Новый пароль",
    confirm: "Повторите новый пароль",
    save: "Сменить пароль",
    short: "Пароль должен содержать не менее 8 символов.",
    mismatch: "Новые пароли не совпадают.",
    done: "Пароль успешно изменён.",
    failed: "Не удалось сменить пароль. Проверьте текущий пароль.",
    weak: "Пароль слишком слабый. Выберите более надёжный.",
    same: "Новый пароль совпадает с текущим.",
    wrongCurrent: "Текущий пароль указан неверно.",
  },
} satisfies Record<Locale, Record<string, string>>;

function field(data: FormData, name: string): string {
  return z.string().catch("").parse(data.get(name));
}

export function PasswordSection({ locale }: { locale: Locale }): ReactElement {
  const text = passwordCopy[locale];
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function change(form: HTMLFormElement): Promise<void> {
    const data = new FormData(form);
    const current = field(data, "current_password");
    const next = field(data, "new_password");
    const confirm = field(data, "confirm_password");
    if (next.length < 8) {
      setMessage(text.short);
      return;
    }
    if (next !== confirm) {
      setMessage(text.mismatch);
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: next, current_password: current });
    setBusy(false);
    if (error === null) {
      form.reset();
      setMessage(text.done);
    } else if (error.code === "weak_password") {
      setMessage(text.weak);
    } else if (error.code === "same_password") {
      setMessage(text.same);
    } else if (error.code === "current_password_mismatch" || error.code === "invalid_credentials") {
      setMessage(text.wrongCurrent);
    } else {
      setMessage(`${text.failed} (${error.message})`);
    }
  }
  return (
    <section className="cet-account-section">
      <h2>{text.title}</h2>
      {message === "" ? null : (
        <p className="cet-feedback" role="status">
          {message}
        </p>
      )}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void change(event.currentTarget);
        }}
      >
        <label className="cet-field">
          {text.current}
          <input name="current_password" type="password" autoComplete="current-password" required />
        </label>
        <div className="cet-form-row">
          <label className="cet-field">
            {text.next}
            <input
              name="new_password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
            />
          </label>
          <label className="cet-field">
            {text.confirm}
            <input
              name="confirm_password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
            />
          </label>
        </div>
        <Button type="submit" disabled={busy}>
          {busy ? "…" : text.save}
        </Button>
      </form>
    </section>
  );
}
