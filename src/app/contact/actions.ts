"use server";

import { MOVMAK_CONTACT_EMAIL } from "@/lib/public-contact";

export type ContactFormState = {
  status: "idle" | "success" | "error";
  message: string;
};

const allowedReasons = new Set([
  "Request a demo",
  "Set up an organization",
  "Partnership or investment",
  "Product support",
  "Other enquiry",
]);

function readText(formData: FormData, name: string, maxLength: number) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

export async function sendContactMessage(_previous: ContactFormState, formData: FormData): Promise<ContactFormState> {
  // Quietly accept bot submissions without sending them.
  if (readText(formData, "website", 200)) return { status: "success", message: "Thanks. Your message has been sent." };

  const name = readText(formData, "name", 120);
  const email = readText(formData, "email", 254);
  const phone = readText(formData, "phone", 40);
  const organization = readText(formData, "organization", 160);
  const location = readText(formData, "location", 120);
  const requestedReason = readText(formData, "reason", 80);
  const message = readText(formData, "message", 2000);
  const reason = allowedReasons.has(requestedReason) ? requestedReason : "Other enquiry";

  if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 10) {
    return { status: "error", message: "Enter your name, a valid email address and a message of at least 10 characters." };
  }

  const apiKey = process.env.RESEND_API_KEY;
  const sender = process.env.RESEND_FROM_EMAIL;
  if (!apiKey || !sender) {
    return { status: "error", message: "The contact form is not ready yet. Please email Movmak directly at movmakapp@gmail.com." };
  }

  const text = [
    `New Movmak website enquiry: ${reason}`,
    "",
    `Name: ${name}`,
    `Email: ${email}`,
    `Phone: ${phone || "Not provided"}`,
    `Organization: ${organization || "Not provided"}`,
    `Location: ${location || "Not provided"}`,
    "",
    "Message:",
    message,
  ].join("\n");

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: sender,
        to: [MOVMAK_CONTACT_EMAIL],
        reply_to: email,
        subject: `Movmak website enquiry: ${reason}`,
        text,
      }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
      return { status: "error", message: "We could not send your message right now. Please try again or email Movmak directly." };
    }
    return { status: "success", message: "Thanks. Your message has been sent to Movmak." };
  } catch {
    return { status: "error", message: "We could not reach the email service. Please try again or email Movmak directly." };
  }
}
