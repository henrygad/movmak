export type ResidentPassState = {
  error: string | null;
  credentialId: string | null;
  qrPayload: string | null;
  code: string | null;
  expiresAt: string | null;
};

export const emptyResidentPassState: ResidentPassState = {
  error: null,
  credentialId: null,
  qrPayload: null,
  code: null,
  expiresAt: null,
};
