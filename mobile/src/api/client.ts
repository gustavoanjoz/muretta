import { ApiError } from './errors';

/** Servidores prontos (Conta > Servidor). O primeiro é o padrão. */
export const SERVERS = [
  { id: 'nuvem', title: 'Nuvem (Cloudflare)', url: 'https://ze-reboco-api.ze-reboco-api.workers.dev' },
  { id: 'local-android', title: 'Este PC (emulador Android)', url: 'http://10.0.2.2:8787' },
  { id: 'local', title: 'Este PC (localhost)', url: 'http://localhost:8787' },
] as const;

export const DEFAULT_BASE_URL = SERVERS[0].url;

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

const toCamel = (key: string) => key.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase());
const toSnake = (key: string) => key.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);

function convertKeys(value: unknown, convert: (key: string) => string): unknown {
  if (Array.isArray(value)) return value.map((v) => convertKeys(v, convert));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [convert(k), convertKeys(v, convert)]));
  }
  return value;
}

export type RequestOptions = {
  query?: Record<string, string | number | undefined | null>;
  body?: unknown;
  token?: string | null;
  signal?: AbortSignal;
};

/**
 * Cliente da API /v1 (contrato em backend/README.md): JSON em snake_case (convertido para camelCase
 * aqui), preços em centavos, erros como {"error": "codigo"}.
 */
export class ApiClient {
  constructor(
    public readonly baseURL: string,
    public readonly token: string | null = null,
  ) {}

  url(path: string, query?: RequestOptions['query']): string {
    const base = this.baseURL.replace(/\/+$/, '');
    const params = Object.entries(query ?? {})
      .filter(([, v]) => v !== undefined && v !== null && v !== '')
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
      .join('&');
    return `${base}/${path.replace(/^\/+/, '')}${params ? `?${params}` : ''}`;
  }

  /** URL de uma foto guardada no R2 (`/img/<key>`). */
  imageURL(key: string): string {
    return this.url(`img/${key}`);
  }

  async send<T>(method: string, path: string, options: RequestOptions = {}): Promise<T> {
    const headers: Record<string, string> = { Accept: 'application/json' };
    const token = options.token ?? this.token;
    if (token) headers.Authorization = `Bearer ${token}`;
    let body: string | undefined;
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(convertKeys(options.body, toSnake));
    }
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    options.signal?.addEventListener('abort', () => controller.abort());
    let response: Response;
    try {
      response = await fetch(this.url(path, options.query), { method, headers, body, signal: controller.signal });
    } catch {
      throw new ApiError('network');
    } finally {
      clearTimeout(timeout);
    }
    const text = await response.text().catch(() => '');
    let data: Json = null;
    if (text) {
      try {
        data = JSON.parse(text) as Json;
      } catch {
        if (response.ok) throw new ApiError('decoding');
      }
    }
    if (!response.ok) {
      const code = data && typeof data === 'object' && !Array.isArray(data) && typeof data.error === 'string' ? data.error : `http_${response.status}`;
      throw new ApiError('server', code, response.status);
    }
    return convertKeys(data, toCamel) as T;
  }

  /** Envia um arquivo (ex.: foto JPEG) como corpo binário. */
  async upload(method: string, path: string, fileUri: string, contentType: string): Promise<void> {
    const file = await fetch(fileUri).then((r) => r.blob());
    let response: Response;
    try {
      response = await fetch(this.url(path), {
        method,
        headers: { 'Content-Type': contentType, ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}) },
        body: file,
      });
    } catch {
      throw new ApiError('network');
    }
    if (!response.ok) {
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      throw new ApiError('server', data?.error ?? `http_${response.status}`, response.status);
    }
  }

  /** URL do WebSocket (ws/wss) para uma rota. */
  webSocketURL(path: string): string {
    return this.url(path).replace(/^http/, 'ws');
  }
}
