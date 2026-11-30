import { BadRequestException } from '@nestjs/common';

import {
  ExistingImageOrderDto,
  NewImageOrderDto,
} from '../dto/cloudinary-image.dto';
import { TCloudinaryImage } from '../types/cloudinary-image-type';

export const validateImageOrder = (
  imageOrder: (ExistingImageOrderDto | NewImageOrderDto)[] | undefined,
  existingImages: TCloudinaryImage[],
  filesToUpload: Express.Multer.File[],
  maxImages: number,
): void => {
  if (imageOrder === undefined) {
    if (filesToUpload.length > 0) {
      throw new BadRequestException(
        "imageOrder est requis lors de l'ajout de nouvelles images",
      );
    }

    return;
  }
  const existingPublicIds = existingImages.map((image) => image.publicId);

  const imagesIdsToKeep = imageOrder
    .filter(
      (image): image is ExistingImageOrderDto => image.type === 'existing',
    )
    .map((image) => image.publicId);

  const invalidImages = imagesIdsToKeep.some(
    (publicId) => !existingPublicIds.includes(publicId),
  );

  if (invalidImages) {
    throw new BadRequestException(
      'Une ou plusieurs images ne sont pas associées à cette ressource',
    );
  }

  const fileIndexesToUpload = imageOrder
    .filter((image): image is NewImageOrderDto => image.type === 'new')
    .map((image) => image.fileIndex);

  const invalidFileIndexes = fileIndexesToUpload.some(
    (index) => index >= filesToUpload.length,
  );

  if (invalidFileIndexes) {
    throw new BadRequestException(
      'Une ou plusieurs références de fichiers sont invalides',
    );
  }

  const hasDuplicateFileIndexes =
    new Set(fileIndexesToUpload).size !== fileIndexesToUpload.length;

  if (hasDuplicateFileIndexes) {
    throw new BadRequestException(
      'Un même fichier ne peut pas être utilisé plusieurs fois',
    );
  }

  if (fileIndexesToUpload.length !== filesToUpload.length) {
    throw new BadRequestException(
      'Tous les fichiers reçus doivent être référencés dans imageOrder',
    );
  }

  if (imageOrder.length > maxImages) {
    throw new BadRequestException(
      `La collection ne doit pas dépasser ${maxImages} photos`,
    );
  }
};
