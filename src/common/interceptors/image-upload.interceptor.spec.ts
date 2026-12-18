import { BadRequestException } from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';

import { imageUploadInterceptor } from './image-upload.interceptor';

jest.mock('@nestjs/platform-express', () => ({
  FilesInterceptor: jest.fn(),
}));

describe('imageUploadInterceptor', () => {
  let fileFilter: (
    req: unknown,
    file: { mimetype: string },
    callback: (error: Error | null, acceptFile: boolean) => void,
  ) => void;

  beforeEach(() => {
    jest.clearAllMocks();

    imageUploadInterceptor();

    const options = jest.mocked(FilesInterceptor).mock.calls[0][2]!;
    fileFilter = options.fileFilter as typeof fileFilter;
  });

  it.each(['image/jpeg', 'image/png', 'image/webp'])(
    'should accept %s files',
    (mimetype) => {
      const callback = jest.fn();

      fileFilter({}, { mimetype }, callback);

      expect(callback).toHaveBeenCalledWith(null, true);
    },
  );

  it('should reject unsupported file formats', () => {
    const callback = jest.fn();

    fileFilter({}, { mimetype: 'image/gif' }, callback);

    expect(callback).toHaveBeenCalledWith(
      expect.any(BadRequestException),
      false,
    );
  });
});
