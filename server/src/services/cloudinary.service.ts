import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import { env } from '../config/env';

export async function uploadImageToCloudinary(filePath: string): Promise<string> {
  const buffer = await fs.readFile(filePath);
  const timestamp = Math.round(Date.now() / 1000);
  const folder = 'campus-safety';
  const signature = createHash('sha1')
    .update(`folder=${folder}&timestamp=${timestamp}${env.cloudinary.apiSecret}`)
    .digest('hex');

  const form = new FormData();
  form.append('file', new Blob([new Uint8Array(buffer)]), 'upload');
  form.append('api_key', env.cloudinary.apiKey);
  form.append('timestamp', String(timestamp));
  form.append('folder', folder);
  form.append('signature', signature);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${env.cloudinary.cloudName}/image/upload`,
    { method: 'POST', body: form },
  );
  if (!response.ok) {
    throw new Error(`Cloudinary upload failed (${response.status})`);
  }
  const data = (await response.json()) as { secure_url?: string };
  if (!data.secure_url) throw new Error('Cloudinary did not return a URL');
  return data.secure_url;
}
