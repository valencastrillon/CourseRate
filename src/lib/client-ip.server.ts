import { isIP } from "node:net";
import { getRequest, getRequestHeaders, getRequestIP } from "@tanstack/react-start/server";

export const UNKNOWN_CLIENT_IP = "unknown";

const MAX_IP_LENGTH = 45;
const HEADER_NAME_PATTERN = /^[a-z0-9-]+$/;
const POSITIVE_INT_PATTERN = /^[1-9]\d*$/;

export type ResolveClientIpInput = {
  socketAddress?: string | null | undefined;
  getHeader: (name: string) => string | null | undefined;
  env?: Record<string, string | undefined> | undefined;
};

export function normalizeValidIp(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > MAX_IP_LENGTH) return null;

  const lower = trimmed.toLowerCase();
  if (lower.startsWith("::ffff:")) {
    const mappedIpv4 = lower.slice(7);
    if (isIP(mappedIpv4) === 4) {
      return mappedIpv4;
    }
  }

  return isIP(lower) !== 0 ? lower : null;
}

function parseTrustedProxyHeader(raw: string | undefined): string | null {
  if (!raw) return null;
  const normalized = raw.trim().toLowerCase();
  if (!normalized || normalized === "x-forwarded-for" || !HEADER_NAME_PATTERN.test(normalized)) {
    return null;
  }
  return normalized;
}

function parseTrustedProxyHops(raw: string | undefined): number | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!POSITIVE_INT_PATTERN.test(trimmed)) return null;
  const hops = Number.parseInt(trimmed, 10);
  return Number.isSafeInteger(hops) && hops >= 1 ? hops : null;
}

function resolveFromForwardedFor(
  headerValue: string | null | undefined,
  hops: number,
): string | null {
  if (!headerValue) return null;
  const entries = headerValue
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
  if (entries.length < hops) return null;
  const targetHop = entries[entries.length - hops];
  return normalizeValidIp(targetHop);
}

export function resolveClientIp({
  socketAddress,
  getHeader,
  env = process.env,
}: ResolveClientIpInput): string {
  const trustedHeader = parseTrustedProxyHeader(env["TRUSTED_PROXY_HEADER"]);
  if (trustedHeader) {
    const fromHeader = normalizeValidIp(getHeader(trustedHeader));
    if (fromHeader) return fromHeader;
  } else {
    const trustedHops = parseTrustedProxyHops(env["TRUSTED_PROXY_HOPS"]);
    if (trustedHops !== null) {
      const fromXff = resolveFromForwardedFor(getHeader("x-forwarded-for"), trustedHops);
      if (fromXff) return fromXff;
    }
  }

  return normalizeValidIp(socketAddress) ?? UNKNOWN_CLIENT_IP;
}

type NodeRuntimeRequest = Request & {
  runtime?: {
    node?: {
      req?: {
        socket?: {
          remoteAddress?: string;
        };
      };
    };
  };
};

function getSocketRemoteAddress(): string | undefined {
  try {
    const req = getRequest() as NodeRuntimeRequest;
    const nodeAddress = req?.runtime?.node?.req?.socket?.remoteAddress;
    if (nodeAddress) return nodeAddress;
  } catch {
    // Fall through to getRequestIP
  }
  try {
    return getRequestIP();
  } catch {
    return undefined;
  }
}

export function getTrustedClientIp(env: Record<string, string | undefined> = process.env): string {
  let headers: Headers | undefined;
  try {
    headers = getRequestHeaders();
  } catch {
    headers = undefined;
  }

  return resolveClientIp({
    socketAddress: getSocketRemoteAddress(),
    getHeader: (name) => headers?.get(name) ?? undefined,
    env,
  });
}
