/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** External admission portal. When empty, "Apply" links use the internal application page. */
  readonly VITE_ADMISSION_PORTAL_URL?: string;
  /** Destination e-mail for job applications (careers). */
  readonly VITE_CAREERS_APPLICATION_EMAIL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
