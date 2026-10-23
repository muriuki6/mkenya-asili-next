"use client";

import { useFormState, useFormStatus } from "react-dom";
import { createBackupAction, verifyBackupAction, type BackupState } from "@/app/admin/database/backups/actions";

function Submit({ children, pending }: { children: React.ReactNode; pending: string }) {
  const { pending: p } = useFormStatus();
  return <button disabled={p} className="admin-btn disabled:opacity-60">{p ? pending : children}</button>;
}

function Msg({ s }: { s: BackupState }) {
  if (!s) return null;
  return <p role="status" className={`mt-3 text-[0.85rem] ${s.ok ? "text-[#2f7d4f]" : "text-danger"}`}>{s.message}</p>;
}

export function CreateBackup() {
  const [state, action] = useFormState(createBackupAction, null as BackupState);
  return (
    <form action={action}>
      <Submit pending="Creating and verifying…">Create backup now</Submit>
      <Msg s={state} />
    </form>
  );
}

export function VerifyBackup({ file }: { file: string }) {
  const [state, action] = useFormState(verifyBackupAction, null as BackupState);
  return (
    <form action={action} className="inline">
      <input type="hidden" name="file" value={file} />
      <button className="text-[0.8rem] text-brand underline">Verify</button>
      {state && <span role="status" className={`ml-2 text-[0.75rem] ${state.ok ? "text-[#2f7d4f]" : "text-danger"}`}>{state.ok ? "✓ " : "✗ "}{state.message.replace(`${file}: `, "")}</span>}
    </form>
  );
}
