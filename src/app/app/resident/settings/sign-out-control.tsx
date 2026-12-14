"use client";

import { useRef, useState } from "react";
import { LogOut } from "lucide-react";
import { logout } from "@/app/login/actions";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";

export function ResidentSignOutControl() {
  const [open, setOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  return <><form ref={formRef} action={logout}><Button className="h-11" variant="destructive" type="button" onClick={() => setOpen(true)}><LogOut />Sign out of this device</Button></form><ConfirmDialog open={open} title="Sign out of Movmak?" description="Your resident pass and services will be unavailable on this device until you sign in again." confirmLabel="Sign out" dangerous onClose={() => setOpen(false)} onConfirm={() => { setOpen(false); formRef.current?.requestSubmit(); }} /></>;
}
