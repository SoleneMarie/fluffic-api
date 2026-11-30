import { PartialType } from '@nestjs/mapped-types';
import { plainToInstance, Transform } from 'class-transformer';
import { IsArray, IsOptional, ValidateNested } from 'class-validator';

import {
  ExistingImageOrderDto,
  NewImageOrderDto,
} from '../../../cloudinary/dto/cloudinary-image.dto';
import { CreateAnimalDto } from '../create-animal/create-animal.dto';

export class UpdateAnimalDto extends PartialType(CreateAnimalDto) {
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      value = JSON.parse(value);
    }

    if (!Array.isArray(value)) {
      return value;
    }

    return value.map((image) => {
      if (image.type === 'existing') {
        return plainToInstance(ExistingImageOrderDto, image);
      }

      if (image.type === 'new') {
        return plainToInstance(NewImageOrderDto, image);
      }

      return image;
    });
  })
  imageOrder?: (ExistingImageOrderDto | NewImageOrderDto)[];
}
