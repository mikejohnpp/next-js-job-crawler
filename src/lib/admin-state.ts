export type UpdateJobState = {
  ok: boolean;
  message: string;
  details?: Array<{ path: string; message: string }>;
};