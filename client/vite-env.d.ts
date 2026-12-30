interface ImportMetaEnv {
  readonly VITE_AUTH0_DOMAIN: string;
  readonly VITE_AUTH0_CLIENT_ID: string;
  readonly VITE_AUTH0_AUDIENCE: string;
  /** Commercial API base ending in `/api`. Partners uses `${url}/partners`. */
  readonly VITE_STORE_API_URL?: string;
  /** Optional accounting API base ending in `/api/accounting`. */
  readonly VITE_ACCOUNTING_API_URL?: string;
  /** Base inventory API ending in `/api`. */
  readonly VITE_INVENTORY_API_URL?: string;
  /** Base identity API, the auth service `/api`. */
  readonly VITE_IDENTITY_API_URL?: string;
  /** Cloudinary cloud name for product photos. */
  readonly VITE_CLOUDINARY_CLOUD_NAME?: string;
  /** Unsigned upload preset that receives product photos. */
  readonly VITE_CLOUDINARY_UPLOAD_PRESET?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
