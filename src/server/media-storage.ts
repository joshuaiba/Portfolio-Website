/**
 * Where uploaded media lives.
 *  - Public derivatives: Vercel Blob (public URLs) in production; .data/media
 *    served by /media/* in development.
 *  - Originals: always AES-256-GCM encrypted with TOKEN_ENCRYPTION_KEY before
 *    storage, then written to a private Blob path (or .data/media/private).
 *    Nothing public can read them.
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { encrypt } from './crypto.ts';
import { ConfigError, serverEnv } from './env.ts';

export interface MediaStorage {
  putPublic(path: string, bytes: Buffer, contentType: string): Promise<string>;
  putPrivateOriginal(path: string, bytes: Buffer): Promise<string>;
}

const LOCAL_ROOT = '.data/media';

export class LocalMediaStorage implements MediaStorage {
  private key: string;
  constructor(key: string) {
    this.key = key;
  }
  async putPublic(path: string, bytes: Buffer) {
    const file = join(LOCAL_ROOT, 'public', path);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, bytes);
    return `/media/${path}`;
  }
  async putPrivateOriginal(path: string, bytes: Buffer) {
    const file = join(LOCAL_ROOT, 'private', `${path}.enc`);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, encrypt(bytes, this.key, `original:${path}`));
    return `local:${path}.enc`;
  }
}

export class BlobMediaStorage implements MediaStorage {
  private token: string;
  private key: string;
  constructor(token: string, key: string) {
    this.token = token;
    this.key = key;
  }
  async putPublic(path: string, bytes: Buffer, contentType: string) {
    const { put } = await import('@vercel/blob');
    const res = await put(`public/${path}`, bytes, { access: 'public', token: this.token, contentType, addRandomSuffix: true });
    return res.url;
  }
  async putPrivateOriginal(path: string, bytes: Buffer) {
    const { put } = await import('@vercel/blob');
    const sealed = encrypt(bytes, this.key, `original:${path}`);
    const privateToken = process.env.BLOB_PRIVATE_READ_WRITE_TOKEN;
    const res = await put(`originals/${path}.enc`, sealed, {
      access: privateToken ? 'private' : 'public', // encrypted either way
      token: privateToken ?? this.token,
      contentType: 'application/octet-stream',
      addRandomSuffix: true,
    });
    return res.pathname;
  }
}

export function mediaStorage(): MediaStorage {
  const env = serverEnv();
  if (!env.encryptionKey) throw new ConfigError('TOKEN_ENCRYPTION_KEY is not configured. See docs/OWNER-SETUP.md.');
  if (env.blobToken) return new BlobMediaStorage(env.blobToken, env.encryptionKey);
  if (env.production) throw new ConfigError('Photo storage is not configured (BLOB_READ_WRITE_TOKEN). See docs/OWNER-SETUP.md.');
  return new LocalMediaStorage(env.encryptionKey);
}
