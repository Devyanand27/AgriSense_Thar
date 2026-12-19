import type { Request, Response, NextFunction } from 'express';

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB limit

interface RateEntry {
  timestamps: number[];
}

const rateBuckets = new Map<string, RateEntry>();

export function createRateLimiter(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const clientIp =
      (typeof req.headers['x-forwarded-for'] === 'string'
        ? req.headers['x-forwarded-for'].split(',')[0]?.trim()
        : undefined) ||
      req.ip ||
      'local';
    const key = `${req.path}:${clientIp}`;
    const now = Date.now();
    const entry = rateBuckets.get(key) ?? { timestamps: [] };
    entry.timestamps = entry.timestamps.filter((ts) => now - ts < windowMs);

    if (entry.timestamps.length >= maxRequests) {
      res.status(429).json({
        error: 'Rate limit exceeded. Please wait a moment before sending another request.',
      });
      return;
    }

    entry.timestamps.push(now);
    rateBuckets.set(key, entry);
    next();
  };
}

export interface ValidatedImage {
  mimeType: 'image/jpeg' | 'image/png';
  base64Data: string;
  byteLength: number;
}

export function validateLeafImageUpload(dataUrlOrBase64: unknown, declaredMime?: unknown): ValidatedImage {
  if (typeof dataUrlOrBase64 !== 'string' || dataUrlOrBase64.trim().length < 32) {
    throw new Error('Please upload or select a valid JPG or PNG leaf image.');
  }

  let rawBase64 = dataUrlOrBase64.trim();
  let detectedMime: string = typeof declaredMime === 'string' ? declaredMime.trim().toLowerCase() : '';

  const dataUrlMatch = /^data:(image\/(?:jpeg|jpg|png));base64,(.+)$/i.exec(rawBase64);
  if (dataUrlMatch) {
    detectedMime = dataUrlMatch[1].toLowerCase();
    rawBase64 = dataUrlMatch[2];
  }

  if (detectedMime === 'image/jpg') {
    detectedMime = 'image/jpeg';
  }

  if (detectedMime !== 'image/jpeg' && detectedMime !== 'image/png') {
    throw new Error('Only JPG and PNG images are allowed for leaf diagnosis.');
  }

  const buffer = Buffer.from(rawBase64, 'base64');
  if (buffer.byteLength === 0 || buffer.byteLength > MAX_IMAGE_BYTES) {
    throw new Error('Image size must be greater than 0 bytes and at most 10 MB.');
  }

  const isJpegMagic =
    buffer.byteLength >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff;

  const isPngMagic =
    buffer.byteLength >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a;

  if (!isJpegMagic && !isPngMagic) {
    throw new Error('Invalid image file signature. Upload a genuine JPG or PNG photo.');
  }

  const headAscii = buffer.subarray(0, Math.min(256, buffer.byteLength)).toString('utf8').toLowerCase();
  if (headAscii.includes('<script') || headAscii.includes('<?php') || headAscii.includes('#!/')) {
    throw new Error('Rejected suspicious file payload.');
  }

  return {
    mimeType: isPngMagic ? 'image/png' : 'image/jpeg',
    base64Data: buffer.toString('base64'),
    byteLength: buffer.byteLength,
  };
}
