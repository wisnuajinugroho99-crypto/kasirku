export interface CoinConnectorConfig {
  serverCode: string;
  clientAccessKey: string;
  apiBaseUrl: string;
  apiClientKey: string;
}

export interface CoinClientBalance {
  no_wa: string;
  customer_name: string;
  coin_free: number;
  coin_reguler: number;
  coin_cadangan: number;
  cadangan_terpakai: number;
  total_coins: number;
  is_unlimited: boolean;
  unlimited_until: string | null;
  free_reset_month: string;
  cadangan_reset_at: string;
  low_coin_warning: boolean;
  stop_next_day: boolean;
  is_blocked_next_day: boolean;
  stop_triggered_date: string | null;
  used_coin_accumulator: number;
  server_purchase_units: number;
}

export interface CoinPaymentInfo {
  admin_wa: string;
  bank_name: string;
  bank_account_no: string;
  bank_account_name: string;
  qr_code_url: string;
  default_free_coins: number;
  default_cadangan_coins: number;
}

export interface CoinOrderRecord {
  order_code: string;
  package_id: string;
  package_name: string;
  package_type?: 'COIN' | 'UNLIMITED' | 'NEGO' | string;
  coin_amount?: number;
  duration_months?: number;
  amount_idr: number;
  status: string;
  qr_code_url?: string;
  payment_payload?: string;
  created_at?: string;
  processed_at?: string;
}

export interface CoinOrderApprovalNotice {
  order_code: string;
  no_wa: string;
  package_name?: string;
  package_type?: 'COIN' | 'UNLIMITED' | 'NEGO' | string;
  coin_amount?: number;
  duration_months?: number;
  total_coins?: number;
}

export interface CoinMutationLog {
  id?: string | number;
  no_wa: string;
  ref_code: string;
  action_type: string;
  coins_delta: number;
  note: string;
  device_id?: string;
  created_at?: string;
}

export interface CoinLogsPayload {
  ok?: boolean;
  no_wa: string;
  device_id?: string;
  logs: CoinMutationLog[];
}

export interface CoinOrderApprovalCallbacks {
  onStatusUpdate: (statusData: CoinStatusPayload) => void;
  onOrderApproved?: (notice: CoinOrderApprovalNotice) => void;
  onConfigUpdate?: () => void;
  onDeviceLocked?: (error: CoinServerError) => void;
}

export interface CoinPackageItem {
  id: string;
  name: string;
  package_type: 'COIN' | 'UNLIMITED' | 'NEGO' | string;
  coin_amount: number;
  duration_months: number;
  price_idr: number;
  description: string;
  qr_code_url: string;
  is_active: boolean;
  sort_order: number;
}

export interface CoinStatusPayload {
  client: CoinClientBalance;
  payment_info: CoinPaymentInfo;
  recent_orders: CoinOrderRecord[];
  packages?: CoinPackageItem[];
  server_time_jakarta: string;
  maintenance?: boolean;
  maintenance_message?: string;
  is_blocked?: boolean;
  block_reason?: string;
}

export interface CoinConsumePayload {
  success: boolean;
  charged_coins: number;
  action_type: 'TRANSAKSI' | 'EKSPOR' | string;
  ref_code: string;
  client?: Partial<CoinClientBalance>;
  message?: string;
}

export interface CoinCreateOrderPayload {
  order_code: string;
  package_id: string;
  package_name: string;
  amount_idr: number;
  status: string;
  qr_code_url: string;
  qr_payload: string;
  payment_info?: Partial<CoinPaymentInfo>;
  message?: string;
}

export type CoinRpcName =
  | 'rpc_client_get_status'
  | 'rpc_client_consume_coins'
  | 'rpc_client_create_order'
  | 'rpc_client_get_logs';

export type CoinErrorCode =
  | 'INVALID_PHONE'
  | 'DEVICE_LOCKED'
  | 'MAINTENANCE'
  | 'BLOCKED'
  | 'COINS_EXHAUSTED'
  | 'OFFLINE'
  | 'SERVER_ERROR';

export const DEVICE_LOCKED_MESSAGE =
  'Nomor ini sudah terdaftar dan terkunci di perangkat lain. Hubungi Admin untuk melakukan Reset Perangkat.';

export class CoinServerError extends Error {
  readonly code: CoinErrorCode;

  constructor(code: CoinErrorCode, message: string) {
    super(message);
    this.name = 'CoinServerError';
    this.code = code;
  }
}

export const FALLBACK_COIN_CONFIG: CoinConnectorConfig = {
  serverCode: 'SRV-CSH-2026-MAIN',
  clientAccessKey: 'CS-WEB-APK-2026-SIG',
  apiBaseUrl: 'https://mahika.mitraweb.it',
  apiClientKey: '',
};

export const FALLBACK_COIN_PACKAGES: CoinPackageItem[] = [
  {
    id: 'pkg-300',
    name: 'Paket 300 Coin',
    package_type: 'COIN',
    coin_amount: 300,
    duration_months: 0,
    price_idr: 29000,
    description: '300 Coin Reguler aktif bulanan tanpa masa hangus',
    qr_code_url: '',
    is_active: true,
    sort_order: 1,
  },
  {
    id: 'pkg-600',
    name: 'Paket 600 Coin',
    package_type: 'COIN',
    coin_amount: 600,
    duration_months: 0,
    price_idr: 49000,
    description: '600 Coin Reguler hemat untuk operasional rutin',
    qr_code_url: '',
    is_active: true,
    sort_order: 2,
  },
  {
    id: 'pkg-1200',
    name: 'Paket 1.200 Coin',
    package_type: 'COIN',
    coin_amount: 1200,
    duration_months: 0,
    price_idr: 99000,
    description: '1.200 Coin Reguler kapasitas besar dan ekonomis',
    qr_code_url: '',
    is_active: true,
    sort_order: 3,
  },
  {
    id: 'pkg-unl-1m',
    name: 'Paket 1 Bulan Unlimited Coin',
    package_type: 'UNLIMITED',
    coin_amount: 0,
    duration_months: 1,
    price_idr: 43000,
    description: 'Transaksi & ekspor tanpa potong saldo selama 1 bulan',
    qr_code_url: '',
    is_active: true,
    sort_order: 4,
  },
  {
    id: 'pkg-unl-3m',
    name: 'Paket 3 Bulan Unlimited Coin',
    package_type: 'UNLIMITED',
    coin_amount: 0,
    duration_months: 3,
    price_idr: 149000,
    description: 'Transaksi & ekspor tanpa batas selama 3 bulan penuh',
    qr_code_url: '',
    is_active: true,
    sort_order: 5,
  },
  {
    id: 'pkg-unl-1y',
    name: 'Paket 1 Tahun Unlimited Coin',
    package_type: 'NEGO',
    coin_amount: 0,
    duration_months: 12,
    price_idr: 0,
    description:
      'Nego langsung via WhatsApp Admin Server. Harga pasti lebih terjangkau dibanding langganan jangka pendek berulang.',
    qr_code_url: '',
    is_active: true,
    sort_order: 6,
  },
];

const DEVICE_ID_STORAGE_KEY = 'kasirku_coin_device_id';
const LEGACY_DEVICE_ID_STORAGE_KEY = 'mahika_coin_device_id';
const DEVICE_ID_COOKIE_NAME = 'kasirku_coin_device_id';
let inMemoryDeviceId = '';

function readCookie(name: string): string {
  try {
    if (typeof document === 'undefined' || !document.cookie) return '';
    const parts = document.cookie.split(';');
    for (const part of parts) {
      const idx = part.indexOf('=');
      if (idx <= 0) continue;
      const k = part.slice(0, idx).trim();
      if (k === name) {
        return decodeURIComponent(part.slice(idx + 1).trim());
      }
    }
  } catch {
    // Ignore cookie read errors
  }
  return '';
}

function writeCookie(name: string, value: string): void {
  try {
    if (typeof document === 'undefined') return;
    document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=315360000; SameSite=Lax`;
  } catch {
    // Ignore cookie write errors
  }
}

function generateDeviceId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `DEV-${crypto.randomUUID()}`;
    }
  } catch {
    // Ignore crypto fallback
  }
  const ts = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).slice(2, 10).toUpperCase();
  return `DEV-${ts}-${rand}`;
}

function readEnv(key: keyof typeof FALLBACK_COIN_CONFIG, envKey: string): string {
  const metaEnv =
    typeof import.meta !== 'undefined' &&
    (import.meta as unknown as { env?: Record<string, string | undefined> }).env
      ? (import.meta as unknown as { env: Record<string, string | undefined> }).env
      : undefined;
  const val = metaEnv?.[envKey]?.trim();
  return val && val.length > 0 ? val : FALLBACK_COIN_CONFIG[key];
}

export class CoinServerConnector {
  readonly config: CoinConnectorConfig;
  private deviceLocked = false;

  constructor(config: CoinConnectorConfig) {
    this.config = {
      serverCode: (config.serverCode || FALLBACK_COIN_CONFIG.serverCode).trim(),
      clientAccessKey: (config.clientAccessKey || FALLBACK_COIN_CONFIG.clientAccessKey).trim(),
      apiBaseUrl: (config.apiBaseUrl || FALLBACK_COIN_CONFIG.apiBaseUrl).trim().replace(/\/+$/, ''),
      apiClientKey: (config.apiClientKey || FALLBACK_COIN_CONFIG.apiClientKey).trim(),
    };
  }

  static getOrCreateDeviceId(): string {
    if (inMemoryDeviceId) return inMemoryDeviceId;

    let stored = '';
    try {
      if (typeof localStorage !== 'undefined') {
        stored = (
          localStorage.getItem(DEVICE_ID_STORAGE_KEY) ||
          localStorage.getItem(LEGACY_DEVICE_ID_STORAGE_KEY) ||
          ''
        ).trim();
      }
    } catch {
      // Ignore storage access errors
    }

    if (!stored) {
      stored = readCookie(DEVICE_ID_COOKIE_NAME).trim();
    }

    if (!stored) {
      stored = generateDeviceId();
    }

    inMemoryDeviceId = stored;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(DEVICE_ID_STORAGE_KEY, stored);
      }
    } catch {
      // Ignore storage write errors
    }
    writeCookie(DEVICE_ID_COOKIE_NAME, stored);
    return stored;
  }

  getDeviceId(): string {
    return CoinServerConnector.getOrCreateDeviceId();
  }

  isDeviceLocked(): boolean {
    return this.deviceLocked;
  }

  clearDeviceLock(): void {
    this.deviceLocked = false;
  }

  static isDeviceLockedError(err: unknown): boolean {
    if (!err) return false;
    if (err instanceof CoinServerError && err.code === 'DEVICE_LOCKED') {
      return true;
    }
    if (typeof err === 'string') {
      return err.toUpperCase().includes('DEVICE_LOCKED');
    }
    if (typeof err === 'object') {
      const rec = err as Record<string, unknown>;
      const combined = [rec.code, rec.error_code, rec.errorCode, rec.message, rec.error, rec.details]
        .filter((v) => v != null)
        .map(String)
        .join(' ');
      if (combined.toUpperCase().includes('DEVICE_LOCKED')) {
        return true;
      }
    }
    return String(err).toUpperCase().includes('DEVICE_LOCKED');
  }

  static isTransientOutage(err: unknown): boolean {
    if (CoinServerConnector.isDeviceLockedError(err)) return false;
    if (err instanceof CoinServerError) {
      return err.code === 'OFFLINE';
    }
    const msg =
      err && typeof err === 'object' && 'message' in err
        ? String((err as { message?: unknown }).message || '').toLowerCase()
        : String(err || '').toLowerCase();
    return (
      msg.includes('failed to fetch') ||
      msg.includes('network') ||
      msg.includes('timeout') ||
      msg.includes('fetcherror')
    );
  }

  static normalizePhone08(raw: string): string {
    const digits = String(raw || '').replace(/\D/g, '');
    if (!digits) {
      throw new CoinServerError('INVALID_PHONE', 'Nomor WhatsApp wajib diisi (format 08xxxxxxxxxx).');
    }
    let normalized = digits;
    if (normalized.startsWith('6208')) {
      normalized = '0' + normalized.slice(3);
    } else if (normalized.startsWith('62')) {
      normalized = '0' + normalized.slice(2);
    } else if (normalized.startsWith('8')) {
      normalized = '0' + normalized;
    }
    if (!normalized.startsWith('08') || normalized.length < 10 || normalized.length > 14) {
      throw new CoinServerError(
        'INVALID_PHONE',
        'Nomor WhatsApp tidak valid. Gunakan format Indonesia 08xxxxxxxxxx (10-14 digit).'
      );
    }
    return normalized;
  }

  static normalizePhone628(raw: string): string {
    const digits = String(raw || '').replace(/\D/g, '');
    if (!digits) return '';
    let normalized = digits;
    if (normalized.startsWith('6208')) {
      normalized = '62' + normalized.slice(3);
    } else if (normalized.startsWith('08')) {
      normalized = '62' + normalized.slice(1);
    } else if (normalized.startsWith('8')) {
      normalized = '62' + normalized;
    }
    return normalized.startsWith('628') && normalized.length >= 11 && normalized.length <= 15
      ? normalized
      : '';
  }

  private assertNotDeviceLocked(): void {
    if (this.deviceLocked) {
      throw new CoinServerError('DEVICE_LOCKED', DEVICE_LOCKED_MESSAGE);
    }
  }

  private buildHeaders(includeContentType = true): Record<string, string> {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'X-Server-Code': this.config.serverCode,
      'X-App-Signature': this.config.clientAccessKey,
      'X-Device-Id': this.getDeviceId(),
    };
    if (includeContentType) {
      headers['Content-Type'] = 'application/json';
    }
    if (this.config.apiClientKey) {
      headers['X-Client-Key'] = this.config.apiClientKey;
    }
    return headers;
  }

  private async requestJson<T>(path: string, init?: RequestInit): Promise<T> {
    const url = `${this.config.apiBaseUrl}${path}`;
    let res: Response;
    try {
      res = await fetch(url, {
        ...init,
        headers: {
          ...this.buildHeaders(Boolean(init?.body)),
          ...(init?.headers as Record<string, string> | undefined),
        },
      });
    } catch (err) {
      throw this.mapError(err);
    }
    const text = await res.text();
    let parsed: Record<string, unknown> = {};
    try {
      parsed = text ? (JSON.parse(text) as Record<string, unknown>) : {};
    } catch {
      parsed = { message: text };
    }
    if (!res.ok || parsed.ok === false || parsed.success === false) {
      const code = String(parsed.code || parsed.error_code || '');
      const msg = String(parsed.message || parsed.error || `HTTP ${res.status}`);
      const errObj = code ? { code, message: msg } : new Error(msg);
      throw this.mapError(errObj);
    }
    return parsed as T;
  }

  private mapError(error: unknown): CoinServerError {
    if (CoinServerConnector.isDeviceLockedError(error)) {
      this.deviceLocked = true;
      return new CoinServerError('DEVICE_LOCKED', DEVICE_LOCKED_MESSAGE);
    }
    if (error instanceof CoinServerError) return error;
    const rawMsg =
      error && typeof error === 'object' && 'message' in error
        ? String((error as { message?: unknown }).message || '')
        : String(error || '');
    const lower = rawMsg.toLowerCase();

    if (
      lower.includes('failed to fetch') ||
      lower.includes('network') ||
      lower.includes('timeout') ||
      lower.includes('fetcherror')
    ) {
      return new CoinServerError(
        'OFFLINE',
        'Tidak dapat terhubung ke server hosting pribadi. Periksa koneksi internet Anda.'
      );
    }
    if (lower.includes('maintenance') || lower.includes('pemeliharaan')) {
      return new CoinServerError(
        'MAINTENANCE',
        rawMsg || 'Coin Server sedang dalam pemeliharaan (maintenance). Silakan coba sesaat lagi.'
      );
    }
    if (lower.includes('blokir') || lower.includes('blocked') || lower.includes('suspended')) {
      return new CoinServerError(
        'BLOCKED',
        rawMsg || 'Akses client diblokir sementara. Hubungi Admin Server melalui WhatsApp.'
      );
    }
    if (
      lower.includes('habis') ||
      lower.includes('insufficient') ||
      lower.includes('stop_next_day') ||
      lower.includes('tidak cukup') ||
      lower.includes('coin')
    ) {
      return new CoinServerError(
        'COINS_EXHAUSTED',
        rawMsg || 'Saldo Coin tidak mencukupi. Lakukan top-up di Menu Pusat Coin.'
      );
    }
    return new CoinServerError('SERVER_ERROR', rawMsg || 'Terjadi gangguan pada server.');
  }

  private normalizeStatusPayload(raw: unknown, fallbackPhone: string): CoinStatusPayload {
    const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
    const rawClient = (obj.client && typeof obj.client === 'object'
      ? obj.client
      : obj) as Record<string, unknown>;
    const rawPay = (obj.payment_info && typeof obj.payment_info === 'object'
      ? obj.payment_info
      : {}) as Record<string, unknown>;

    const coinFree = Number(rawClient.coin_free ?? 0);
    const coinReguler = Number(rawClient.coin_reguler ?? 0);
    const coinCadangan = Number(rawClient.coin_cadangan ?? 0);
    const totalCoins = Number(rawClient.total_coins ?? coinFree + coinReguler + coinCadangan);
    const isUnlimited = Boolean(rawClient.is_unlimited ?? false);
    const lowWarning = Boolean(
      rawClient.low_coin_warning ?? (!isUnlimited && totalCoins <= 15)
    );
    const isBlockedNextDay = Boolean(
      rawClient.is_blocked_next_day ?? rawClient.stop_next_day ?? false
    );

    if (Boolean(obj.maintenance)) {
      throw new CoinServerError(
        'MAINTENANCE',
        String(obj.maintenance_message || 'Coin Server sedang dalam pemeliharaan (maintenance).')
      );
    }
    if (Boolean(obj.is_blocked)) {
      throw new CoinServerError(
        'BLOCKED',
        String(obj.block_reason || 'Akun client diblokir sementara oleh Admin Server.')
      );
    }

    const recentOrdersRaw = Array.isArray(obj.recent_orders) ? obj.recent_orders : [];
    const recentOrders: CoinOrderRecord[] = recentOrdersRaw.map((o) => {
      const rec = (o && typeof o === 'object' ? o : {}) as Record<string, unknown>;
      return {
        order_code: String(rec.order_code ?? rec.id ?? ''),
        package_id: String(rec.package_id ?? ''),
        package_name: String(rec.package_name ?? ''),
        package_type: rec.package_type ? String(rec.package_type) : undefined,
        coin_amount: rec.coin_amount != null ? Number(rec.coin_amount) : undefined,
        duration_months: rec.duration_months != null ? Number(rec.duration_months) : undefined,
        amount_idr: Number(rec.amount_idr ?? rec.price_idr ?? 0),
        status: String(rec.status ?? 'PENDING'),
        qr_code_url: rec.qr_code_url ? String(rec.qr_code_url) : '',
        payment_payload: rec.payment_payload ? String(rec.payment_payload) : '',
        created_at: rec.created_at ? String(rec.created_at) : '',
        processed_at: rec.processed_at ? String(rec.processed_at) : undefined,
      };
    });

    return {
      client: {
        no_wa: String(rawClient.no_wa || fallbackPhone),
        customer_name: String(rawClient.customer_name ?? ''),
        coin_free: coinFree,
        coin_reguler: coinReguler,
        coin_cadangan: coinCadangan,
        cadangan_terpakai: Number(rawClient.cadangan_terpakai ?? 0),
        total_coins: totalCoins,
        is_unlimited: isUnlimited,
        unlimited_until: rawClient.unlimited_until ? String(rawClient.unlimited_until) : null,
        free_reset_month: String(rawClient.free_reset_month ?? ''),
        cadangan_reset_at: String(rawClient.cadangan_reset_at ?? ''),
        low_coin_warning: lowWarning,
        stop_next_day: Boolean(rawClient.stop_next_day ?? false),
        is_blocked_next_day: isBlockedNextDay,
        stop_triggered_date: rawClient.stop_triggered_date
          ? String(rawClient.stop_triggered_date)
          : null,
        used_coin_accumulator: Number(rawClient.used_coin_accumulator ?? 0),
        server_purchase_units: Number(rawClient.server_purchase_units ?? 0),
      },
      payment_info: {
        admin_wa: String(rawPay.admin_wa ?? ''),
        bank_name: String(rawPay.bank_name ?? 'BCA'),
        bank_account_no: String(rawPay.bank_account_no ?? ''),
        bank_account_name: String(rawPay.bank_account_name ?? ''),
        qr_code_url: String(rawPay.qr_code_url ?? ''),
        default_free_coins: Number(rawPay.default_free_coins ?? 300),
        default_cadangan_coins: Number(rawPay.default_cadangan_coins ?? 100),
      },
      recent_orders: recentOrders,
      packages: Array.isArray(obj.packages)
        ? (obj.packages as CoinPackageItem[])
        : undefined,
      server_time_jakarta: String(obj.server_time_jakarta ?? ''),
    };
  }

  async getStatus(rawPhone: string): Promise<CoinStatusPayload> {
    const phone = CoinServerConnector.normalizePhone08(rawPhone);
    const deviceId = this.getDeviceId();
    const data = await this.requestJson<Record<string, unknown>>(
      `/api/coin/status?no_wa=${encodeURIComponent(phone)}&p_device_id=${encodeURIComponent(deviceId)}`,
      { method: 'GET' }
    );
    this.deviceLocked = false;
    return this.normalizeStatusPayload(data, phone);
  }

  async getPackages(): Promise<CoinPackageItem[]> {
    try {
      const data = await this.requestJson<CoinPackageItem[] | { packages?: CoinPackageItem[] }>(
        '/api/coin/packages',
        { method: 'GET' }
      );
      const list = Array.isArray(data)
        ? data
        : Array.isArray(data?.packages)
          ? data.packages
          : [];
      if (list.length === 0) return FALLBACK_COIN_PACKAGES;
      return list
        .filter((row) => row.is_active !== false)
        .sort((a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0));
    } catch {
      return FALLBACK_COIN_PACKAGES;
    }
  }

  async consumeTransaction(rawPhone: string, refCode = ''): Promise<CoinConsumePayload> {
    this.assertNotDeviceLocked();
    const phone = CoinServerConnector.normalizePhone08(rawPhone);
    const data = await this.requestJson<Record<string, unknown>>('/api/coin/consume', {
      method: 'POST',
      body: JSON.stringify({
        no_wa: phone,
        action_type: 'TRANSAKSI',
        ref_code: refCode,
        p_device_id: this.getDeviceId(),
        app_signature: this.config.clientAccessKey,
      }),
    });
    return this.normalizeConsumePayload(data, 'TRANSAKSI', refCode);
  }

  async consumeExport(rawPhone: string, refCode = ''): Promise<CoinConsumePayload> {
    this.assertNotDeviceLocked();
    const phone = CoinServerConnector.normalizePhone08(rawPhone);
    const data = await this.requestJson<Record<string, unknown>>('/api/coin/consume', {
      method: 'POST',
      body: JSON.stringify({
        no_wa: phone,
        action_type: 'EKSPOR',
        ref_code: refCode,
        p_device_id: this.getDeviceId(),
        app_signature: this.config.clientAccessKey,
      }),
    });
    return this.normalizeConsumePayload(data, 'EKSPOR', refCode);
  }

  async consumeAddEmployee(rawPhone: string, refCode = ''): Promise<CoinConsumePayload> {
    return this.consumeActionCoins(rawPhone, 'ADD_KARYAWAN', 75, refCode);
  }

  async consumeRegisterCloud(rawPhone: string, refCode = ''): Promise<CoinConsumePayload> {
    return this.consumeActionCoins(rawPhone, 'REGISTER_CLOUD', 100, refCode);
  }

  async consumeActionCoins(
    rawPhone: string,
    actionType: string,
    cost: number,
    refCode = ''
  ): Promise<CoinConsumePayload> {
    this.assertNotDeviceLocked();
    const phone = CoinServerConnector.normalizePhone08(rawPhone);
    const cleanCost = Math.max(1, Math.floor(cost));
    const data = await this.requestJson<Record<string, unknown>>('/api/coin/consume-action', {
      method: 'POST',
      body: JSON.stringify({
        no_wa: phone,
        action_type: actionType.trim().toUpperCase(),
        cost: cleanCost,
        ref_code: refCode,
        p_device_id: this.getDeviceId(),
        app_signature: this.config.clientAccessKey,
      }),
    });
    return this.normalizeConsumePayload(data, actionType, refCode);
  }

  private normalizeConsumePayload(
    raw: unknown,
    actionType: string,
    refCode: string
  ): CoinConsumePayload {
    const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
    if (obj.success === false) {
      const code = String(obj.code || obj.error_code || '');
      const msg = String(obj.message || obj.error || 'Saldo Coin tidak mencukupi.');
      throw this.mapError(code ? { code, message: msg } : new Error(msg));
    }
    return {
      success: obj.success !== false,
      charged_coins: Number(
        obj.charged_coins ?? obj.coins_charged ?? obj.deducted ?? (actionType === 'EKSPOR' ? 50 : 1)
      ),
      action_type: String(obj.action_type ?? actionType),
      ref_code: String(obj.ref_code ?? refCode),
      client: (obj.client as Partial<CoinClientBalance> | undefined) || undefined,
      message: obj.message ? String(obj.message) : undefined,
    };
  }

  async createOrder(rawPhone: string, packageId: string): Promise<CoinCreateOrderPayload> {
    this.assertNotDeviceLocked();
    const phone = CoinServerConnector.normalizePhone08(rawPhone);
    const cleanPkgId = String(packageId || '').trim();
    if (!cleanPkgId) {
      throw new CoinServerError('SERVER_ERROR', 'Pilih paket Coin terlebih dahulu.');
    }
    const obj = await this.requestJson<Record<string, unknown>>('/api/coin/orders', {
      method: 'POST',
      body: JSON.stringify({
        no_wa: phone,
        package_id: cleanPkgId,
        p_device_id: this.getDeviceId(),
        app_signature: this.config.clientAccessKey,
      }),
    });

    const orderObj = (obj.order && typeof obj.order === 'object'
      ? obj.order
      : obj) as Record<string, unknown>;

    const orderCode = String(
      orderObj.order_code ?? orderObj.order_id ?? orderObj.code ?? ''
    );
    const amountIdr = Number(orderObj.amount_idr ?? orderObj.price_idr ?? orderObj.total_idr ?? 0);
    const pkgName = String(orderObj.package_name ?? cleanPkgId);
    const qrPayload = String(
      orderObj.qr_payload ??
        orderObj.qris_payload ??
        orderObj.payment_payload ??
        `${orderCode}|${phone}|${amountIdr}|${pkgName}`
    );

    return {
      order_code: orderCode,
      package_id: String(orderObj.package_id ?? cleanPkgId),
      package_name: pkgName,
      amount_idr: amountIdr,
      status: String(orderObj.status ?? 'PENDING'),
      qr_code_url: String(orderObj.qr_code_url ?? obj.qr_code_url ?? ''),
      qr_payload: qrPayload,
      payment_info: (obj.payment_info as Partial<CoinPaymentInfo> | undefined) || undefined,
      message: obj.message ? String(obj.message) : undefined,
    };
  }

  async getLogs(rawPhone: string, limit = 50): Promise<CoinLogsPayload> {
    const phone = CoinServerConnector.normalizePhone08(rawPhone);
    const cleanLimit = Math.max(1, Math.min(200, Math.floor(limit)));
    const deviceId = this.getDeviceId();
    const obj = await this.requestJson<Record<string, unknown>>(
      `/api/coin/logs?no_wa=${encodeURIComponent(phone)}&p_device_id=${encodeURIComponent(deviceId)}&limit=${cleanLimit}`,
      { method: 'GET' }
    );
    const rawLogs = Array.isArray(obj.logs) ? obj.logs : [];
    const logs: CoinMutationLog[] = rawLogs.map((entry) => {
      const rec = (entry && typeof entry === 'object' ? entry : {}) as Record<string, unknown>;
      return {
        id: rec.id != null ? String(rec.id) : undefined,
        no_wa: String(rec.no_wa ?? phone),
        ref_code: String(rec.ref_code ?? ''),
        action_type: String(rec.action_type ?? ''),
        coins_delta: Number(rec.coins_delta ?? 0),
        note: String(rec.note ?? ''),
        device_id: rec.device_id ? String(rec.device_id) : undefined,
        created_at: rec.created_at ? String(rec.created_at) : undefined,
      };
    });
    return {
      ok: obj.ok !== false,
      no_wa: phone,
      device_id: deviceId,
      logs,
    };
  }

  async callRpc(
    rpcName: CoinRpcName,
    params: {
      p_no_wa?: string;
      no_wa?: string;
      p_action_type?: string;
      p_cost?: number;
      p_ref_code?: string;
      p_package_id?: string;
      p_limit?: number;
      p_device_id?: string;
    }
  ): Promise<unknown> {
    const rawPhone = String(params.p_no_wa || params.no_wa || '');
    switch (rpcName) {
      case 'rpc_client_get_status':
        return this.getStatus(rawPhone);
      case 'rpc_client_consume_coins': {
        const actionType = String(params.p_action_type || 'TRANSAKSI').trim().toUpperCase();
        const refCode = String(params.p_ref_code || '');
        if (actionType === 'TRANSAKSI') {
          return this.consumeTransaction(rawPhone, refCode);
        }
        if (actionType === 'EKSPOR') {
          return this.consumeExport(rawPhone, refCode);
        }
        return this.consumeActionCoins(rawPhone, actionType, Number(params.p_cost ?? 1), refCode);
      }
      case 'rpc_client_create_order':
        return this.createOrder(rawPhone, String(params.p_package_id || ''));
      case 'rpc_client_get_logs':
        return this.getLogs(rawPhone, Number(params.p_limit ?? 50));
    }
  }

  rpcClientGetStatus(rawPhone: string): Promise<CoinStatusPayload> {
    return this.getStatus(rawPhone);
  }

  rpcClientConsumeCoins(
    rawPhone: string,
    actionType = 'TRANSAKSI',
    cost = 1,
    refCode = ''
  ): Promise<CoinConsumePayload> {
    return this.callRpc('rpc_client_consume_coins', {
      p_no_wa: rawPhone,
      p_action_type: actionType,
      p_cost: cost,
      p_ref_code: refCode,
      p_device_id: this.getDeviceId(),
    }) as Promise<CoinConsumePayload>;
  }

  rpcClientCreateOrder(rawPhone: string, packageId: string): Promise<CoinCreateOrderPayload> {
    return this.createOrder(rawPhone, packageId);
  }

  rpcClientGetLogs(rawPhone: string, limit = 50): Promise<CoinLogsPayload> {
    return this.getLogs(rawPhone, limit);
  }

  subscribeOrderApproval(
    rawPhone: string,
    callbacks: CoinOrderApprovalCallbacks
  ): () => void {
    const phone = CoinServerConnector.normalizePhone08(rawPhone);
    if (!phone) {
      throw new CoinServerError('INVALID_PHONE', 'Nomor HP/WA tidak valid (wajib format 08...).');
    }

    const seenKey = `mahika_seen_approved_${phone}`;
    let seenCodes: Set<string>;
    try {
      const rawSeen =
        typeof localStorage !== 'undefined' ? localStorage.getItem(seenKey) || '[]' : '[]';
      const parsedSeen = JSON.parse(rawSeen);
      seenCodes = new Set(Array.isArray(parsedSeen) ? parsedSeen.map(String) : []);
    } catch {
      seenCodes = new Set();
    }
    const pendingCodes = new Set<string>();
    let timer: ReturnType<typeof setInterval> | null = null;
    let socket: WebSocket | null = null;
    let disposed = false;

    const saveSeen = () => {
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(seenKey, JSON.stringify(Array.from(seenCodes).slice(-30)));
        }
      } catch {
        // Ignore storage quota errors
      }
    };

    const stopAll = () => {
      disposed = true;
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
      if (socket) {
        try {
          socket.close();
        } catch {
          // Ignore close error
        }
        socket = null;
      }
    };

    const syncNow = async () => {
      if (disposed) return;
      try {
        const res = await this.getStatus(phone);
        if (disposed) return;
        callbacks.onStatusUpdate(res);

        const orders = Array.isArray(res?.recent_orders) ? res.recent_orders : [];
        let hasPending = false;

        for (const ord of orders) {
          const statusUpper = String(ord.status || '').toUpperCase();
          if (statusUpper === 'PENDING') {
            hasPending = true;
            if (ord.order_code) pendingCodes.add(ord.order_code);
          } else if (
            (statusUpper === 'APPROVED' || statusUpper === 'PAID') &&
            ord.order_code &&
            !seenCodes.has(ord.order_code)
          ) {
            const approvedAtStr = ord.processed_at || ord.created_at || '';
            const approvedAt = approvedAtStr ? new Date(approvedAtStr).getTime() : NaN;
            const isFresh =
              pendingCodes.has(ord.order_code) ||
              (!Number.isNaN(approvedAt) && Date.now() - approvedAt <= 180000);
            seenCodes.add(ord.order_code);
            pendingCodes.delete(ord.order_code);
            if (isFresh) {
              callbacks.onOrderApproved?.({
                order_code: ord.order_code,
                no_wa: phone,
                package_name: ord.package_name,
                package_type: ord.package_type,
                coin_amount: ord.coin_amount,
                duration_months: ord.duration_months,
                total_coins: res?.client?.total_coins,
              });
            }
          }
        }
        saveSeen();

        if (hasPending && !timer && !disposed) {
          timer = setInterval(() => {
            if (typeof document === 'undefined' || document.visibilityState === 'visible') {
              void syncNow();
            }
          }, 10000);
        } else if (!hasPending && timer) {
          clearInterval(timer);
          timer = null;
        }
      } catch (err) {
        if (CoinServerConnector.isDeviceLockedError(err)) {
          stopAll();
          callbacks.onDeviceLocked?.(
            err instanceof CoinServerError
              ? err
              : new CoinServerError('DEVICE_LOCKED', DEVICE_LOCKED_MESSAGE)
          );
        }
        // Keep silent during transient outages so UI remains responsive
      }
    };

    if (typeof WebSocket !== 'undefined') {
      try {
        const wsBase = this.config.apiBaseUrl
          .replace(/^https:\/\//i, 'wss://')
          .replace(/^http:\/\//i, 'ws://');
        socket = new WebSocket(
          `${wsBase}/ws/coin?no_wa=${encodeURIComponent(phone)}&p_device_id=${encodeURIComponent(this.getDeviceId())}`
        );
        socket.onmessage = (event) => {
          if (disposed || typeof event.data !== 'string') return;
          try {
            const evt = JSON.parse(event.data) as Record<string, unknown>;
            const evtType = String(evt.event || evt.type || '').toUpperCase();
            if (evtType === 'CONFIG_UPDATED') {
              callbacks.onConfigUpdate?.();
              void syncNow();
              return;
            }
            if (evt.no_wa && String(evt.no_wa) !== phone) return;
            const orderCode = evt.order_code ? String(evt.order_code) : '';
            if (evtType === 'ORDER_APPROVED' && orderCode && !seenCodes.has(orderCode)) {
              seenCodes.add(orderCode);
              pendingCodes.delete(orderCode);
              saveSeen();
              callbacks.onOrderApproved?.({
                order_code: orderCode,
                no_wa: phone,
                package_name: evt.package_name ? String(evt.package_name) : undefined,
                package_type: evt.package_type
                  ? (String(evt.package_type) as CoinOrderApprovalNotice['package_type'])
                  : undefined,
                coin_amount: evt.coin_amount != null ? Number(evt.coin_amount) : undefined,
                duration_months: evt.duration_months != null ? Number(evt.duration_months) : undefined,
                total_coins: evt.total_coins != null ? Number(evt.total_coins) : undefined,
              });
            }
            void syncNow();
          } catch {
            // Ignore malformed realtime payload
          }
        };
      } catch {
        socket = null;
      }
    }

    const onFocus = () => {
      void syncNow();
    };
    const onVisibilityChange = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        void syncNow();
      }
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('focus', onFocus);
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibilityChange);
    }
    void syncNow();

    return () => {
      stopAll();
      if (typeof window !== 'undefined') {
        window.removeEventListener('focus', onFocus);
      }
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibilityChange);
      }
    };
  }
}

export const coinClient = new CoinServerConnector({
  serverCode: readEnv('serverCode', 'VITE_SERVER_CODE'),
  clientAccessKey: readEnv('clientAccessKey', 'VITE_APP_SIGNATURE'),
  apiBaseUrl: readEnv('apiBaseUrl', 'VITE_API_BASE_URL'),
  apiClientKey: readEnv('apiClientKey', 'API_CLIENT_KEY'),
});
