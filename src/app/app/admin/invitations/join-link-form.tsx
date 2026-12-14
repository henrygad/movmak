"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { AppIcon } from "@/components/app-icon";
import { announceActionToast } from "@/components/action-toast-bridge";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { createJoinLink, revokeJoinLink, type JoinLinkState } from "./actions";

const initial: JoinLinkState = { error: null, joinLinkId: null, joinPath: null, message: null };
const storageKey = (id: string) => `movmak:join-link:${id}`;

export function JoinLinkForm() {
  const [state, action, pending] = useActionState(createJoinLink, initial);

  useEffect(() => {
    if (state.joinLinkId && state.joinPath) {
      window.sessionStorage.setItem(storageKey(state.joinLinkId), state.joinPath);
    }
  }, [state.joinLinkId, state.joinPath]);

  return <>
    <form action={action} className="admin-link-builder">
    <div className="admin-link-builder-heading">
      <span><AppIcon name="user-plus" size={24} /></span>
      <div><h2>Create a secure join link</h2><p>Choose who may use this link and how long it should remain available.</p></div>
    </div>
    <fieldset className="admin-link-choice-group">
      <legend>Member type</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        <Choice name="role" value="host" title="Resident" description="For residents and household account holders" defaultChecked icon="members" />
        <Choice name="role" value="security" title="Security" description="For authorized gate security personnel" icon="security" />
      </div>
    </fieldset>
    <fieldset className="admin-link-choice-group">
      <legend>Link expiry</legend>
      <div className="grid grid-cols-3 gap-2">
        <Duration value="1" label="1 day" />
        <Duration value="7" label="7 days" defaultChecked />
        <Duration value="30" label="30 days" />
      </div>
    </fieldset>
    <button className="button-primary self-end" disabled={pending}>{pending ? "Creating…" : "Create join link"}</button>
    {state.error ? <p className="alert-error sm:col-span-3" role="alert">{state.error}</p> : null}
    </form>
    {state.joinPath ? <JoinPath key={state.joinLinkId} path={state.joinPath} message={state.message} /> : null}
  </>;
}

function Choice({ name, value, title, description, defaultChecked = false, icon }: { name: string; value: string; title: string; description: string; defaultChecked?: boolean; icon: "members" | "security" }) {
  return <label className="admin-link-choice">
    <input className="peer sr-only" type="radio" name={name} value={value} defaultChecked={defaultChecked} />
    <span className="admin-link-choice-icon"><AppIcon name={icon} size={21} /></span>
    <span><strong>{title}</strong><small>{description}</small></span>
    <i aria-hidden="true" />
  </label>;
}

function Duration({ value, label, defaultChecked = false }: { value: string; label: string; defaultChecked?: boolean }) {
  return <label className="admin-link-duration">
    <input className="peer sr-only" type="radio" name="durationDays" value={value} defaultChecked={defaultChecked} />
    <span>{label}</span>
  </label>;
}

function JoinPath({ path, message }: { path: string; message: string | null }) {
  const [feedback, setFeedback] = useState(message);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (feedback) announceActionToast(feedback);
  }, [feedback]);

  return <section className="admin-join-link-result" aria-labelledby="new-join-link-title">
    <div className="admin-join-link-result-heading">
      <span><AppIcon name="arrow-right" size={22} /></span>
      <div>
        <p className="eyebrow">New link created</p>
        <h2 id="new-join-link-title">Ready to share</h2>
        <p role="status">{feedback}</p>
      </div>
    </div>
    <div className="admin-join-link-copy-row">
      <p className="admin-join-link-path">{path}</p>
      <button className="button-primary" type="button" onClick={async () => {
      await navigator.clipboard.writeText(`${window.location.origin}${path}`);
      setCopied(true);
      setFeedback("Join link copied.");
      window.setTimeout(() => setCopied(false), 2000);
    }}>{copied ? "Copied" : "Copy link"}</button>
    </div>
  </section>;
}

export function JoinLinkActions({ id }: { id: string }) {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [viewPath, setViewPath] = useState<string | null>(null);
  const [viewOpen, setViewOpen] = useState(false);
  const [revokeOpen, setRevokeOpen] = useState(false);

  useEffect(() => {
    if (message) announceActionToast(message, message.includes("no longer") ? "error" : "success");
  }, [message]);

  function viewLink() {
    const path = window.sessionStorage.getItem(storageKey(id));
    setViewPath(path);
    setMessage(path ? null : "This browser no longer has the secret link. Revoke it and create a new one if you need another copy.");
    setViewOpen(true);
  }

  return <div className="flex flex-wrap gap-2">
    <button className="button-secondary" type="button" disabled={pending} onClick={viewLink}>View</button>
    <button className="button-ghost" type="button" disabled={pending} onClick={() => setRevokeOpen(true)}>Revoke</button>
    {message ? <p className="w-full text-xs text-slate-600" role="status">{message}</p> : null}
    <ConfirmDialog
      open={viewOpen}
      title="Organization join link"
      description={viewPath ? `${window.location.origin}${viewPath}` : "For security, Movmak stores only a hash of the link. This browser does not have the original secret."}
      confirmLabel={viewPath ? "Copy link" : "Close"}
      cancelLabel="Back"
      onClose={() => setViewOpen(false)}
      onConfirm={() => {
        if (viewPath) {
          void navigator.clipboard.writeText(`${window.location.origin}${viewPath}`);
          setMessage("Join link copied.");
        }
        setViewOpen(false);
      }}
    />
    <ConfirmDialog
      open={revokeOpen}
      title="Revoke this join link?"
      description="Anyone with this URL will immediately lose the ability to request membership. This cannot be undone."
      confirmLabel="Revoke link"
      dangerous
      onClose={() => setRevokeOpen(false)}
      onConfirm={() => {
        setRevokeOpen(false);
        startTransition(async () => {
          const result = await revokeJoinLink(id);
          if (!result.error) window.sessionStorage.removeItem(storageKey(id));
          setMessage(result.error ?? result.message);
        });
      }}
    />
  </div>;
}
