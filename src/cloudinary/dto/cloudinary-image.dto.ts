import { IsIn, IsInt, IsString, Min } from 'class-validator';

export class ImageOrderDto {
  @IsIn(['existing', 'new'])
  type: 'existing' | 'new';
}

export class ExistingImageOrderDto {
  @IsIn(['existing'])
  type: 'existing';

  @IsString()
  publicId: string;
}

export class NewImageOrderDto {
  @IsIn(['new'])
  type: 'new';

  @IsInt()
  @Min(0)
  fileIndex: number;
}
