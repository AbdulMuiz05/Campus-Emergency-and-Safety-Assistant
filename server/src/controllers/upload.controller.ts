import fs from 'node:fs/promises';
import type { Request, Response } from 'express';
import { env, isCloudinaryConfigured } from '../config/env';
import { ApiError } from '../utils/ApiError';
import { created } from '../utils/responses';
import { uploadImageToCloudinary } from '../services/cloudinary.service';

export async function uploadFile(req: Request, res: Response) {
  if (!req.file) throw ApiError.badRequest('Choose an image to upload');

  if (isCloudinaryConfigured) {
    try {
      const url = await uploadImageToCloudinary(req.file.path);
      await fs.unlink(req.file.path).catch(() => undefined);
      return created(res, { url }, 'Image uploaded');
    } catch (error) {
      await fs.unlink(req.file.path).catch(() => undefined);
      console.error('[upload] Cloudinary error:', (error as Error).message);
      throw new ApiError(502, 'Image upload service is unavailable. Please try again.');
    }
  }

  if (env.isVercel) {
    await fs.unlink(req.file.path).catch(() => undefined);
    throw new ApiError(
      503,
      'Image uploads are not available on this deployment. Configure the CLOUDINARY_* variables to enable them.',
    );
  }

  return created(res, { url: `${env.apiUrl}/uploads/${req.file.filename}` }, 'Image uploaded');
}
