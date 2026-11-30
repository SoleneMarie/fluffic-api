import { BadRequestException } from '@nestjs/common';

import { TCloudinaryImage } from '../types/cloudinary-image-type';
import { validateImageOrder } from './validate-image-order.util';

describe('validateImageOrder', () => {
  const imageA: TCloudinaryImage = {
    url: 'https://cloudinary.test/image-a.jpg',
    publicId: 'folder/image-a',
  };

  const imageB: TCloudinaryImage = {
    url: 'https://cloudinary.test/image-b.jpg',
    publicId: 'folder/image-b',
  };

  const createFile = (): Express.Multer.File =>
    ({
      originalname: 'new-image.jpg',
      buffer: Buffer.from('fake image'),
    }) as Express.Multer.File;

  const maxImages = 5;

  it('should accept undefined imageOrder', () => {
    expect(() =>
      validateImageOrder(undefined, [imageA], [], maxImages),
    ).not.toThrow();
  });

  it('should reject files if imageOrder is undefined', () => {
    expect(() =>
      validateImageOrder(undefined, [], [createFile()], maxImages),
    ).toThrow(BadRequestException);
  });

  it('should accept an existing image belonging to the resource', () => {
    const imageOrder = [
      {
        type: 'existing',
        publicId: imageA.publicId,
      },
    ] as const;

    expect(() =>
      validateImageOrder(imageOrder as any, [imageA, imageB], [], maxImages),
    ).not.toThrow();
  });

  it('should reject an existing image that does not belong to the resource', () => {
    const imageOrder = [
      {
        type: 'existing',
        publicId: 'folder/unknown-image',
      },
    ] as any;

    expect(() =>
      validateImageOrder(imageOrder, [imageA, imageB], [], maxImages),
    ).toThrow(BadRequestException);
  });

  it('should accept a valid new image reference', () => {
    const imageOrder = [
      {
        type: 'new',
        fileIndex: 0,
      },
    ] as any;

    expect(() =>
      validateImageOrder(imageOrder, [], [createFile()], maxImages),
    ).not.toThrow();
  });

  it('should reject an invalid fileIndex', () => {
    const imageOrder = [
      {
        type: 'new',
        fileIndex: 1,
      },
    ] as any;

    expect(() =>
      validateImageOrder(imageOrder, [], [createFile()], maxImages),
    ).toThrow(BadRequestException);
  });

  it('should reject duplicate file indexes', () => {
    const imageOrder = [
      {
        type: 'new',
        fileIndex: 0,
      },
      {
        type: 'new',
        fileIndex: 0,
      },
    ] as any;

    expect(() =>
      validateImageOrder(imageOrder, [], [createFile()], maxImages),
    ).toThrow(BadRequestException);
  });

  it('should reject files that are not referenced in imageOrder', () => {
    const imageOrder = [
      {
        type: 'new',
        fileIndex: 0,
      },
    ] as any;

    expect(() =>
      validateImageOrder(
        imageOrder,
        [],
        [createFile(), createFile()],
        maxImages,
      ),
    ).toThrow(BadRequestException);
  });

  it('should reject an imageOrder exceeding the maximum number of images', () => {
    const imageOrder = [
      { type: 'existing', publicId: 'folder/image-1' },
      { type: 'existing', publicId: 'folder/image-2' },
      { type: 'existing', publicId: 'folder/image-3' },
      { type: 'existing', publicId: 'folder/image-4' },
      { type: 'existing', publicId: 'folder/image-5' },
      { type: 'existing', publicId: 'folder/image-6' },
    ] as any;

    const existingImages = imageOrder.map((image: { publicId: string }) => ({
      url: 'https://cloudinary.test/image.jpg',
      publicId: image.publicId,
    }));

    expect(() =>
      validateImageOrder(imageOrder, existingImages, [], maxImages),
    ).toThrow(BadRequestException);
  });

  it('should accept a combination of existing and new images', () => {
    const imageOrder = [
      {
        type: 'existing',
        publicId: imageA.publicId,
      },
      {
        type: 'new',
        fileIndex: 0,
      },
    ] as any;

    expect(() =>
      validateImageOrder(
        imageOrder,
        [imageA, imageB],
        [createFile()],
        maxImages,
      ),
    ).not.toThrow();
  });
});
