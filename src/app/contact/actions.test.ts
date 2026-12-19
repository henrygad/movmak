import { afterEach, describe, expect, it, vi } from "vitest";
import { sendContactMessage } from "./actions";

function validForm() {
  const form = new FormData();
  form.set("name", "Amina Bello");
  form.set("email", "amina@example.com");
  form.set("phone", "+234 800 000 0000");
  form.set("organization", "Palm Grove Estate");
  form.set("location", "Lagos");
  form.set("reason", "Request a demo");
  form.set("message", "Please show us how Movmak works for our estate.");
  return form;
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("sendContactMessage", () => {
  it("rejects invalid contact details without calling the email provider", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const form = validForm();
    form.set("email", "not-an-email");

    const result = await sendContactMessage({ status: "idle", message: "" }, form);

    expect(result.status).toBe("error");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reports when Resend is not configured", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("RESEND_FROM_EMAIL", "");

    const result = await sendContactMessage({ status: "idle", message: "" }, validForm());

    expect(result.status).toBe("error");
    expect(result.message).toContain("movmakapp@gmail.com");
  });

  it("sends valid enquiries to Movmak with the sender as reply-to", async () => {
    vi.stubEnv("RESEND_API_KEY", "test_resend_key");
    vi.stubEnv("RESEND_FROM_EMAIL", "Movmak <no-reply@movmak.com>");
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await sendContactMessage({ status: "idle", message: "" }, validForm());

    expect(result).toEqual({ status: "success", message: "Thanks. Your message has been sent to Movmak." });
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, request] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    expect(request.headers).toMatchObject({ Authorization: "Bearer test_resend_key" });
    expect(JSON.parse(String(request.body))).toMatchObject({
      to: ["movmakapp@gmail.com"],
      reply_to: "amina@example.com",
      subject: "Movmak website enquiry: Request a demo",
    });
  });

  it("silently ignores bot honeypot submissions", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const form = validForm();
    form.set("website", "spam.example");

    const result = await sendContactMessage({ status: "idle", message: "" }, form);

    expect(result.status).toBe("success");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
