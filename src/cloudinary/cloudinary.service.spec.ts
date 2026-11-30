import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { v2 as cloudinary } from 'cloudinary';

import { CloudinaryService } from './cloudinary.service';
import { TCloudinaryImage } from './types/cloudinary-image-type';

describe('CloudinaryService', () => {
  let service: CloudinaryService;

  const config = {
    CLOUDINARY_CLOUD_NAME: 'test-cloud',
    CLOUDINARY_API_KEY: 'test-key',
    CLOUDINARY_API_SECRET: 'test-secret',
  };

  const existingImages: TCloudinaryImage[] = [
    {
      url: 'https://cloudinary.test/image-a.jpg',
      publicId: 'folder/image-a',
    },
    {
      url: 'https://cloudinary.test/image-b.jpg',
      publicId: 'folder/image-b',
    },
  ];

  const uploadedImage: TCloudinaryImage = {
    url: 'https://cloudinary.test/image-c.jpg',
    publicId: 'folder/image-c',
  };

  const files = [
    { buffer: Buffer.from('image-a') },
    { buffer: Buffer.from('image-b') },
  ] as Express.Multer.File[];

  let uploadStreamSpy: jest.SpyInstance;
  let destroySpy: jest.SpyInstance;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CloudinaryService,
        {
          provide: ConfigService,
          useValue: {
            getOrThrow: jest.fn(
              (key: string) => config[key as keyof typeof config],
            ),
          },
        },
      ],
    }).compile();

    service = module.get<CloudinaryService>(CloudinaryService);

    uploadStreamSpy = jest.spyOn(cloudinary.uploader, 'upload_stream');
    destroySpy = jest.spyOn(cloudinary.uploader, 'destroy');
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('uploadImage', () => {
    const file = {
      buffer: Buffer.from('test-image'),
    } as Express.Multer.File;

    const folder = 'fluffic/organizations/1/animals/1';

    it('should upload an image and return its URL and public ID', async () => {
      const cloudinaryResult = {
        secure_url: 'https://cloudinary.test/image.jpg',
        public_id: 'folder/image',
      };

      uploadStreamSpy.mockImplementation((_options, callback) => {
        callback(undefined, cloudinaryResult as never);

        return {
          end: jest.fn(),
        } as never;
      });

      const result = await service.uploadImage(file, folder);

      expect(uploadStreamSpy).toHaveBeenCalledWith(
        {
          folder,
          resource_type: 'image',
        },
        expect.any(Function),
      );

      expect(result).toEqual({
        url: cloudinaryResult.secure_url,
        publicId: cloudinaryResult.public_id,
      });
    });

    it('should reject if Cloudinary returns an error', async () => {
      const error = new Error('Upload failed');

      uploadStreamSpy.mockImplementation((_options, callback) => {
        callback(error as never);

        return {
          end: jest.fn(),
        } as never;
      });

      await expect(service.uploadImage(file, folder)).rejects.toThrow(
        'Upload failed',
      );
    });

    it('should reject if Cloudinary returns no result', async () => {
      uploadStreamSpy.mockImplementation((_options, callback) => {
        callback(undefined, undefined);

        return {
          end: jest.fn(),
        } as never;
      });

      await expect(service.uploadImage(file, folder)).rejects.toThrow(
        'Cloudinary upload returned no result',
      );
    });
  });

  describe('deleteImage', () => {
    it('should delete an image using its public ID', async () => {
      destroySpy.mockResolvedValue({
        result: 'ok',
      });

      await service.deleteImage('folder/image-a');

      expect(destroySpy).toHaveBeenCalledWith('folder/image-a', {
        resource_type: 'image',
      });
    });

    it('should propagate an error if Cloudinary deletion fails', async () => {
      destroySpy.mockRejectedValue(new Error('Deletion failed'));

      await expect(service.deleteImage('folder/image-a')).rejects.toThrow(
        'Deletion failed',
      );
    });
  });

  describe('updateImages', () => {
    let uploadImageSpy: jest.SpyInstance;

    beforeEach(() => {
      uploadImageSpy = jest.spyOn(service, 'uploadImage');
    });

    it('should keep existing images and append new uploads when imageOrder is undefined', async () => {
      uploadImageSpy.mockResolvedValue(uploadedImage);

      const result = await service.updateImages(
        undefined,
        existingImages,
        [files[0]],
        'test-folder',
      );

      expect(result).toEqual({
        images: [...existingImages, uploadedImage],
        failedUploadsCount: 0,
      });

      expect(uploadImageSpy).toHaveBeenCalledTimes(1);
    });

    it('should return an empty collection when imageOrder is empty', async () => {
      const result = await service.updateImages(
        [],
        existingImages,
        [],
        'test-folder',
      );

      expect(result).toEqual({
        images: [],
        failedUploadsCount: 0,
      });

      expect(uploadImageSpy).not.toHaveBeenCalled();
    });

    it('should keep only the existing images referenced in imageOrder', async () => {
      const imageOrder = [
        {
          type: 'existing',
          publicId: 'folder/image-b',
        },
      ] as const;

      const result = await service.updateImages(
        [...imageOrder],
        existingImages,
        [],
        'test-folder',
      );

      expect(result).toEqual({
        images: [existingImages[1]],
        failedUploadsCount: 0,
      });

      expect(uploadImageSpy).not.toHaveBeenCalled();
    });

    it('should add new images in the order specified by imageOrder', async () => {
      const imageC: TCloudinaryImage = {
        url: 'https://cloudinary.test/image-c.jpg',
        publicId: 'folder/image-c',
      };

      const imageD: TCloudinaryImage = {
        url: 'https://cloudinary.test/image-d.jpg',
        publicId: 'folder/image-d',
      };

      uploadImageSpy
        .mockResolvedValueOnce(imageC)
        .mockResolvedValueOnce(imageD);

      const imageOrder = [
        { type: 'new', fileIndex: 1 },
        { type: 'existing', publicId: 'folder/image-a' },
        { type: 'new', fileIndex: 0 },
      ] as const;

      const result = await service.updateImages(
        [...imageOrder],
        existingImages,
        files,
        'test-folder',
      );

      expect(result).toEqual({
        images: [imageD, existingImages[0], imageC],
        failedUploadsCount: 0,
      });
    });

    it('should count failed uploads and keep only successful uploads', async () => {
      uploadImageSpy
        .mockResolvedValueOnce(uploadedImage)
        .mockRejectedValueOnce(new Error('Upload failed'));

      const imageOrder = [
        { type: 'new', fileIndex: 0 },
        { type: 'new', fileIndex: 1 },
      ] as const;

      const result = await service.updateImages(
        [...imageOrder],
        [],
        files,
        'test-folder',
      );

      expect(result).toEqual({
        images: [uploadedImage],
        failedUploadsCount: 1,
      });
    });

    it('should skip a failed upload while keeping existing images', async () => {
      uploadImageSpy.mockRejectedValue(new Error('Upload failed'));

      const imageOrder = [
        { type: 'existing', publicId: 'folder/image-a' },
        { type: 'new', fileIndex: 0 },
      ] as const;

      const result = await service.updateImages(
        [...imageOrder],
        existingImages,
        [files[0]],
        'test-folder',
      );

      expect(result).toEqual({
        images: [existingImages[0]],
        failedUploadsCount: 1,
      });
    });
  });
});
