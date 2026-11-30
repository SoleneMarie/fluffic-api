import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import {
  ExistingImageOrderDto,
  ImageOrderDto,
  NewImageOrderDto,
} from './cloudinary-image.dto';

describe('ImageOrderDto', () => {
  it('should accept existing as type', async () => {
    const dto = plainToInstance(ImageOrderDto, {
      type: 'existing',
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
  });

  it('should accept new as type', async () => {
    const dto = plainToInstance(ImageOrderDto, {
      type: 'new',
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
  });

  it('should reject an invalid type', async () => {
    const dto = plainToInstance(ImageOrderDto, {
      type: 'unknown',
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('type');
  });
});

describe('ExistingImageOrderDto', () => {
  it('should accept a valid existing image', async () => {
    const dto = plainToInstance(ExistingImageOrderDto, {
      type: 'existing',
      publicId: 'folder/image-a',
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
  });

  it('should reject an invalid type', async () => {
    const dto = plainToInstance(ExistingImageOrderDto, {
      type: 'new',
      publicId: 'folder/image-a',
    });

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'type')).toBe(true);
  });

  it('should reject a missing publicId', async () => {
    const dto = plainToInstance(ExistingImageOrderDto, {
      type: 'existing',
    });

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'publicId')).toBe(true);
  });

  it('should reject a non-string publicId', async () => {
    const dto = plainToInstance(ExistingImageOrderDto, {
      type: 'existing',
      publicId: 123,
    });

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'publicId')).toBe(true);
  });
});

describe('NewImageOrderDto', () => {
  it('should accept a valid new image', async () => {
    const dto = plainToInstance(NewImageOrderDto, {
      type: 'new',
      fileIndex: 0,
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
  });

  it('should accept a fileIndex greater than zero', async () => {
    const dto = plainToInstance(NewImageOrderDto, {
      type: 'new',
      fileIndex: 2,
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
  });

  it('should reject an invalid type', async () => {
    const dto = plainToInstance(NewImageOrderDto, {
      type: 'existing',
      fileIndex: 0,
    });

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'type')).toBe(true);
  });

  it('should reject a missing fileIndex', async () => {
    const dto = plainToInstance(NewImageOrderDto, {
      type: 'new',
    });

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'fileIndex')).toBe(true);
  });

  it('should reject a negative fileIndex', async () => {
    const dto = plainToInstance(NewImageOrderDto, {
      type: 'new',
      fileIndex: -1,
    });

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'fileIndex')).toBe(true);
  });

  it('should reject a non-integer fileIndex', async () => {
    const dto = plainToInstance(NewImageOrderDto, {
      type: 'new',
      fileIndex: 1.5,
    });

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'fileIndex')).toBe(true);
  });

  it('should reject a string fileIndex', async () => {
    const dto = plainToInstance(NewImageOrderDto, {
      type: 'new',
      fileIndex: '0',
    });

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'fileIndex')).toBe(true);
  });
});
