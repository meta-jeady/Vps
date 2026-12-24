export const DEFAULT_VLESS_TEMPLATE =
  'vless://d8a6b1c2-3f4e-4a5b-8c9d-1e2f3a4b5c6d@googleapis.com:443?encryption=none&security=tls&sni=ws.batch.com&type=ws&host=kcorp-deployer.ai.studio&path=%2F@kcorp-tech237#@KCORP-TECH';

export const DEFAULT_HOST_PLACEHOLDER = 'kcorp-deployer.ai.studio';

const PLACEHOLDER_HOSTS = new Set([
  'votre-host.domaine.com',
  'mon host ici',
  '{{host}}',
]);

export function isPlaceholderHost(host: string): boolean {
  const normalized = (host || '').trim().toLowerCase();
  if (!normalized) return true;
  if (PLACEHOLDER_HOSTS.has(normalized)) return true;
  if (normalized.includes('mon host ici') || normalized.includes('{{host}}')) return true;
  return false;
}

export interface ParsedVlessUri {
  raw: string;
  uuid: string;
  server: string;
  port: string;
  encryption: string;
  security: string;
  sni: string;
  type: string;
  host: string;
  hostExplicit: string;
  path: string;
  name: string;
  params: Record<string, string>;
}

export function generateDeviceId(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const pick = (len: number) =>
    Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `OR-${pick(4)}-${pick(4)}`;
}

export function isValidAppId(id: string): boolean {
  return /^(OR|XV)-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(id.trim().toUpperCase());
}

function safeDecodeURIComponent(value: string): string {
  let current = value;
  for (let i = 0; i < 2; i++) {
    try {
      const decoded = decodeURIComponent(current);
      if (decoded === current) break;
      current = decoded;
    } catch {
      break;
    }
  }
  return current;
}

/**
 * Parses a VLESS URI safely even when `path` or `#remark` contains `@`,
 * spaces, or URL-encoded tokens (e.g. `path=%2F@kcorp-tech237#@KCORP-TECH`),
 * preserving distinct `server`, `sni`, `host`, `type`, `security`, and `encryption`.
 */
export function parseVlessUri(rawUrl: string): ParsedVlessUri | null {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed.toLowerCase().startsWith('vless://')) return null;

  try {
    const body = trimmed.slice('vless://'.length);
    const hashIdx = body.indexOf('#');
    const beforeHash = hashIdx >= 0 ? body.slice(0, hashIdx) : body;
    const rawHash = hashIdx >= 0 ? body.slice(hashIdx + 1) : '';

    const qIdx = beforeHash.indexOf('?');
    const authority = qIdx >= 0 ? beforeHash.slice(0, qIdx) : beforeHash;
    const rawQuery = qIdx >= 0 ? beforeHash.slice(qIdx + 1) : '';

    // Split on the last '@' so special characters in UUID never break server parsing
    const atIdx = authority.lastIndexOf('@');
    if (atIdx < 0) return null;

    const rawUuid = authority.slice(0, atIdx).trim();
    const rawHostPort = authority.slice(atIdx + 1).replace(/\/+$/, '').trim();
    if (!rawUuid || !rawHostPort) return null;

    let server = rawHostPort;
    let port = '443';

    if (rawHostPort.startsWith('[')) {
      // IPv6 host: [::1]:443
      const closeBracket = rawHostPort.indexOf(']');
      if (closeBracket < 0) return null;
      server = rawHostPort.slice(1, closeBracket);
      const afterBracket = rawHostPort.slice(closeBracket + 1);
      if (afterBracket.startsWith(':') && afterBracket.length > 1) {
        port = afterBracket.slice(1);
      }
    } else {
      const colonIdx = rawHostPort.lastIndexOf(':');
      if (colonIdx > 0) {
        server = rawHostPort.slice(0, colonIdx).trim();
        const candidatePort = rawHostPort.slice(colonIdx + 1).trim();
        if (/^\d+$/.test(candidatePort)) {
          port = candidatePort;
        }
      }
    }

    if (!server) return null;

    const params: Record<string, string> = {};
    if (rawQuery) {
      for (const pair of rawQuery.split('&')) {
        if (!pair) continue;
        const eqIdx = pair.indexOf('=');
        const key = (eqIdx >= 0 ? pair.slice(0, eqIdx) : pair).trim().toLowerCase();
        const val = eqIdx >= 0 ? pair.slice(eqIdx + 1) : '';
        if (key) params[key] = val;
      }
    }

    const rawHostParam = params['host'] ? safeDecodeURIComponent(params['host']).trim() : '';
    const sni = params['sni'] ? safeDecodeURIComponent(params['sni']).trim() : '';
    const path = params['path'] ? safeDecodeURIComponent(params['path']) : '/';
    const type = (params['type'] || 'ws').toLowerCase();
    const security = (params['security'] || 'tls').toLowerCase();
    const encryption = (params['encryption'] || 'none').toLowerCase();
    const name = rawHash ? safeDecodeURIComponent(rawHash) : 'Orange VLESS Fast';

    const host = rawHostParam || sni || server;

    return {
      raw: trimmed,
      uuid: safeDecodeURIComponent(rawUuid),
      server,
      port,
      encryption,
      security,
      sni,
      type,
      host,
      hostExplicit: rawHostParam,
      path,
      name,
      params,
    };
  } catch {
    return null;
  }
}

/**
 * Extracts a usable non-placeholder `host=` value from a VLESS URI template.
 */
export function extractHostFromVless(template: string): string {
  const parsed = parseVlessUri(template);
  if (!parsed) return '';
  const rawParam = parsed.hostExplicit;
  if (!rawParam || isPlaceholderHost(rawParam)) return '';
  return rawParam;
}

/**
 * Injects the configured Host cleanly into the VLESS URI at `host=...`,
 * replacing `mon host ici ` or `{{HOST}}` or any existing `host` parameter
 * while preserving `encryption`, `security`, `sni`, `type`, `path` (incl. `@`),
 * and the `#remark` intact.
 */
export function buildVlessWithHost(template: string, rawHost: string): string {
  const cleanHost = rawHost.trim();
  const base = (template || DEFAULT_VLESS_TEMPLATE).trim();

  if (!cleanHost) return base;

  // Replace explicit placeholder tokens first if present
  if (base.includes('{{HOST}}')) {
    return base.replace(/\{\{HOST\}\}/g, encodeURIComponent(cleanHost));
  }

  try {
    const hashIndex = base.indexOf('#');
    const withoutHash = hashIndex >= 0 ? base.slice(0, hashIndex) : base;
    const hashPart = hashIndex >= 0 ? base.slice(hashIndex) : '';

    const qIndex = withoutHash.indexOf('?');
    if (qIndex < 0) {
      return `${withoutHash}?host=${encodeURIComponent(cleanHost)}${hashPart}`;
    }

    const prefix = withoutHash.slice(0, qIndex);
    const queryStr = withoutHash.slice(qIndex + 1);
    const parts = queryStr.split('&').filter(Boolean);
    let foundHost = false;
    const nextParts = parts.map((pair) => {
      const eqIdx = pair.indexOf('=');
      const key = eqIdx >= 0 ? pair.slice(0, eqIdx) : pair;
      if (key.toLowerCase() === 'host') {
        foundHost = true;
        return `host=${encodeURIComponent(cleanHost)}`;
      }
      return pair;
    });

    if (!foundHost) {
      nextParts.push(`host=${encodeURIComponent(cleanHost)}`);
    }

    return `${prefix}?${nextParts.join('&')}${hashPart}`;
  } catch {
    return base.replace(/host=[^&#]*/i, `host=${encodeURIComponent(cleanHost)}`);
  }
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export function addDaysIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + Math.max(1, Math.round(days)));
  return d.toISOString().split('T')[0];
}
