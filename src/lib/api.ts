import type {
  Build,
  Display,
  FirmwareEnvironment,
  KeyboardStatus,
  KeycodeInfo,
  Keymap,
  ProfileSummary,
  ScreenPreview,
  Template,
  Validation,
} from './types';

const DEFAULT_URL = 'http://127.0.0.1:4242';
const LOCAL_HOSTS = ['127.0.0.1', 'localhost'];

export class ApiError extends Error {
  readonly code: string;
  readonly details: string[];

  constructor(code: string, message: string, details: string[] = []) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.details = details;
  }
}

export class CorneApi {
  private readonly baseUrl: string;

  private constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  /**
   * `corne serve --web` puts the API on this same address; any other way of opening
   * the page has it on the default port. Null when corne-cli is not running.
   */
  static async connect(): Promise<CorneApi | null> {
    const configured = import.meta.env.PUBLIC_CORNE_API as string | undefined;
    const { origin, hostname } = window.location;
    const candidates = configured ? [configured] : LOCAL_HOSTS.includes(hostname) ? [origin, DEFAULT_URL] : [DEFAULT_URL];
    for (const url of new Set(candidates)) {
      const api = new CorneApi(url);
      const health = await api.request<{ name: string }>('GET', '/health').catch(() => null);
      if (health?.name === 'corne-cli') return api;
    }
    return null;
  }

  keycodes = (): Promise<KeycodeInfo[]> => this.request('GET', '/keycodes');
  templates = (): Promise<Template[]> => this.request('GET', '/templates');

  profiles = (): Promise<ProfileSummary[]> => this.request('GET', '/profiles');
  profile = (name: string): Promise<Keymap> => this.request('GET', profilePath(name));
  createFromTemplate = (name: string, template: string): Promise<Keymap> =>
    this.request('POST', '/profiles', { name, template });
  createFromKeymap = (name: string, keymap: Omit<Keymap, 'name'>): Promise<Keymap> =>
    this.request('POST', '/profiles', { name, keymap });
  save = (keymap: Keymap): Promise<Keymap> => this.request('PUT', profilePath(keymap.name), keymap);
  remove = (name: string): Promise<void> => this.request('DELETE', profilePath(name));

  validate = (keymap: Keymap): Promise<Validation> => this.request('POST', '/keymap/validate', keymap);

  previewScreen = (display: Display, layerNames: readonly string[]): Promise<ScreenPreview> =>
    this.request('POST', '/oled/preview', { display, layerNames });

  keyboard = (): Promise<KeyboardStatus> => this.request('GET', '/keyboard');
  readKeyboard = async (profile?: string): Promise<string[][][]> => {
    const query = profile === undefined ? '' : `?profile=${encodeURIComponent(profile)}`;
    return (await this.request<{ layers: string[][][] }>('GET', `/keyboard/layers${query}`)).layers;
  };
  writeKeyboard = (keymap: Keymap): Promise<{ written: number }> => this.request('PUT', '/keyboard/layers', keymap);

  firmware = (): Promise<FirmwareEnvironment> => this.request('GET', '/firmware');
  bootloader = (): Promise<{ volume: string | null }> => this.request('GET', '/firmware/bootloader');
  startBuild = (profile: string): Promise<Build> => this.request('POST', '/firmware/builds', { profile });
  build = (id: string, from: number): Promise<Build> => this.request('GET', `/firmware/builds/${id}?from=${from}`);
  flash = (id: string): Promise<{ volume: string }> => this.request('POST', `/firmware/builds/${id}/flash`);

  private async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/api${path}`, {
        method,
        ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
      });
    } catch {
      throw new ApiError('OFFLINE', 'corne-cli dejó de responder. Fijate que `corne serve` siga abierto.');
    }
    if (response.status === 204) return undefined as T;

    const data = (await response.json().catch(() => null)) as { error?: { code: string; message: string; details?: string[] } } | null;
    if (!response.ok || data === null) {
      const { code = 'UNKNOWN', message = `Error ${response.status}`, details } = data?.error ?? {};
      throw new ApiError(code, message, details);
    }
    return data as T;
  }
}

function profilePath(name: string): string {
  return `/profiles/${encodeURIComponent(name)}`;
}
