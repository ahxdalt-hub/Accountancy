import { createSign } from 'node:crypto';

/**
 * Cloudflare Stream signed playback. Server only.
 *
 * Env:
 *   CLOUDFLARE_STREAM_CUSTOMER_CODE
 *   CLOUDFLARE_STREAM_SIGNING_KEY_ID
 *   CLOUDFLARE_STREAM_SIGNING_KEY   (RSA private key, PEM)
 *
 * No video is connected yet. When a lesson gets a videoId and these values exist,
 * playback URLs are signed per request and expire.
 */

export type StreamConfig = { customerCode: string; keyId: string; privateKey: string };
export type PlaybackUrls = { hls: string; mp4: string };

export function getStreamConfig(): StreamConfig | null {
  const customerCode = process.env.CLOUDFLARE_STREAM_CUSTOMER_CODE?.trim();
  const keyId = process.env.CLOUDFLARE_STREAM_SIGNING_KEY_ID?.trim();
  const rawKey = process.env.CLOUDFLARE_STREAM_SIGNING_KEY?.trim();
  if (!customerCode || !keyId || !rawKey) return null;
  return { customerCode, keyId, privateKey: rawKey.replace(/\\n/g, '\n') };
}

function base64url(input: string): string {
  return Buffer.from(input, 'utf8').toString('base64url');
}

export function createStreamToken(videoId: string, ttlSeconds = 60 * 60 * 4): string | null {
  const config = getStreamConfig();
  if (!config) return null;

  const now = Math.floor(Date.now() / 1000);
  const header = { alg: 'RS256', kid: config.keyId, typ: 'JWT' };
  const payload = {
    sub: videoId,
    kid: config.keyId,
    iat: now,
    exp: now + ttlSeconds,
    // Allows the progressive MP4 URL, which works in every browser without hls.js.
    downloadable: true,
  };

  const signingInput = `${base64url(JSON.stringify(header))}.${base64url(JSON.stringify(payload))}`;
  try {
    const signer = createSign('RSA-SHA256');
    signer.update(signingInput);
    signer.end();
    const signature = signer.sign(config.privateKey).toString('base64url');
    return `${signingInput}.${signature}`;
  } catch (error) {
    console.error('[cloudflare] Could not sign stream token:', error instanceof Error ? error.message : error);
    return null;
  }
}

export function getStreamPlayback(videoId: string | undefined, ttlSeconds?: number): PlaybackUrls | null {
  if (!videoId) return null;
  const config = getStreamConfig();
  if (!config) return null;
  const token = createStreamToken(videoId, ttlSeconds);
  if (!token) return null;

  const base = `https://customer-${config.customerCode}.cloudflarestream.com`;
  return {
    hls: `${base}/${token}/manifest/video.m3u8`,
    mp4: `${base}/${token}/downloads/default.mp4`,
  };
}
