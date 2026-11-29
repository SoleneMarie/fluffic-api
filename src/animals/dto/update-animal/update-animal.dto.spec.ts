import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import {
  ExistingImageOrderDto,
  NewImageOrderDto,
} from '../../../cloudinary/dto/cloudinary-image.dto';
import { UpdateAnimalDto } from './update-animal.dto';

describe('UpdateAnimalDto', () => {
  it('should accept an empty DTO', async () => {
    const dto = plainToInstance(UpdateAnimalDto, {});

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
  });

  it('should accept a valid imageOrder with existing images', async () => {
    const dto = plainToInstance(UpdateAnimalDto, {
      imageOrder: [
        {
          type: 'existing',
          publicId: 'folder/image-a',
        },
      ],
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.imageOrder?.[0]).toBeInstanceOf(ExistingImageOrderDto);
  });

  it('should accept a valid imageOrder with new images', async () => {
    const dto = plainToInstance(UpdateAnimalDto, {
      imageOrder: [
        {
          type: 'new',
          fileIndex: 0,
        },
      ],
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.imageOrder?.[0]).toBeInstanceOf(NewImageOrderDto);
  });

  it('should accept a mixed imageOrder', async () => {
    const dto = plainToInstance(UpdateAnimalDto, {
      imageOrder: [
        {
          type: 'existing',
          publicId: 'folder/image-a',
        },
        {
          type: 'new',
          fileIndex: 0,
        },
      ],
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.imageOrder?.[0]).toBeInstanceOf(ExistingImageOrderDto);
    expect(dto.imageOrder?.[1]).toBeInstanceOf(NewImageOrderDto);
  });

  it('should accept imageOrder as a JSON string', async () => {
    const dto = plainToInstance(UpdateAnimalDto, {
      imageOrder: JSON.stringify([
        {
          type: 'existing',
          publicId: 'folder/image-a',
        },
      ]),
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
    expect(dto.imageOrder?.[0]).toBeInstanceOf(ExistingImageOrderDto);
  });

  it('should reject a non-array imageOrder', async () => {
    const dto = plainToInstance(UpdateAnimalDto, {
      imageOrder: {
        type: 'existing',
        publicId: 'folder/image-a',
      },
    });

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'imageOrder')).toBe(true);
  });

  it('should reject an invalid image type', async () => {
    const dto = plainToInstance(UpdateAnimalDto, {
      imageOrder: [
        {
          type: 'unknown',
        },
      ],
    });

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'imageOrder')).toBe(true);
    expect(errors[0].children?.length).toBeGreaterThan(0);
  });

  it('should reject an existing image without publicId', async () => {
    const dto = plainToInstance(UpdateAnimalDto, {
      imageOrder: [
        {
          type: 'existing',
        },
      ],
    });

    const errors = await validate(dto);

    const imageOrderError = errors.find(
      (error) => error.property === 'imageOrder',
    );

    const imageError = imageOrderError?.children?.[0];

    const publicIdError = imageError?.children?.find(
      (error) => error.property === 'publicId',
    );

    expect(publicIdError?.constraints).toBeDefined();
  });

  it('should reject a new image with a negative fileIndex', async () => {
    const dto = plainToInstance(UpdateAnimalDto, {
      imageOrder: [
        {
          type: 'new',
          fileIndex: -1,
        },
      ],
    });

    const errors = await validate(dto);

    const imageOrderError = errors.find(
      (error) => error.property === 'imageOrder',
    );

    const imageError = imageOrderError?.children?.[0];

    const fileIndexError = imageError?.children?.find(
      (error) => error.property === 'fileIndex',
    );

    expect(fileIndexError?.constraints).toBeDefined();
  });

  it('should accept imageOrder as undefined', async () => {
    const dto = plainToInstance(UpdateAnimalDto, {
      name: 'Poupette updated',
    });

    const errors = await validate(dto);

    expect(errors).toHaveLength(0);
  });
});
