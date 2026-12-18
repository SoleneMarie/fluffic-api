import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { CloudinaryService } from '../cloudinary/cloudinary.service';
import { validateImageOrder } from '../cloudinary/utils/validate-image-order.util';
import { Organization } from '../organizations/entities/organization.entity';
import { CreateAnimalDto } from './dto/create-animal/create-animal.dto';
import { SearchAnimalsDto } from './dto/search-animal/search-animals.dto';
import { UpdateAnimalDto } from './dto/update-animal/update-animal.dto';
import { Animal } from './entities/animal.entity';
import {
  toAnimalResponse,
  toListItemAnimalResponse,
} from './mappers/animal-response.mappers';
import { AnimalResponse } from './models/animal-response.model';
import { PaginatedAnimals } from './models/paginated-animals.model';
import { TCreateAnimalResponse } from './types';

@Injectable()
export class AnimalsService {
  constructor(
    @InjectRepository(Animal)
    private readonly animalRepository: Repository<Animal>,
    @InjectRepository(Organization)
    private readonly organizationRepository: Repository<Organization>,
    private readonly cloudinaryService: CloudinaryService,
  ) {}

  async create(
    createAnimalDto: CreateAnimalDto,
    files: Express.Multer.File[],
    organizationId: number,
  ): Promise<TCreateAnimalResponse> {
    const organization = await this.organizationRepository.findOneBy({
      id: organizationId,
    });

    if (!organization) {
      throw new NotFoundException(`Organisation ${organizationId} introuvable`);
    }
    const animal = this.animalRepository.create(
      Object.assign(new Animal(), createAnimalDto, {
        adopted: false,
        deleted: false,
        organization,
      }),
    );
    const savedAnimal = await this.animalRepository.save(animal);

    const cloudinaryFolder = `fluffic/organizations/${organizationId}/animals/${savedAnimal.id}`;

    const uploadResults = await Promise.allSettled(
      files.map((file) =>
        this.cloudinaryService.uploadImage(file, cloudinaryFolder),
      ),
    );

    const uploadedImages = uploadResults
      .filter((result) => result.status === 'fulfilled')
      .map((result) => result.value);

    const failedUploadsCount = uploadResults.filter(
      (result) => result.status === 'rejected',
    ).length;

    savedAnimal.images = uploadedImages;

    try {
      const updatedAnimal = await this.animalRepository.save(savedAnimal);
      return {
        animal: updatedAnimal,
        failedUploadsCount,
      };
    } catch (error) {
      await Promise.allSettled(
        uploadedImages.map((image) =>
          this.cloudinaryService.deleteImage(image.publicId),
        ),
      );

      throw error;
    }
  }

  async findAll(filters: SearchAnimalsDto): Promise<PaginatedAnimals> {
    const query = this.animalRepository
      .createQueryBuilder('animal')
      .leftJoinAndSelect('animal.organization', 'organization');

    query.andWhere('animal.deleted = :deleted', {
      deleted: false,
    });

    if (filters.species?.length) {
      query.andWhere('animal.species IN (:...species)', {
        species: filters.species,
      });
    }

    if (filters.tags?.length) {
      query.andWhere('jsonb_exists_any(animal.tags, ARRAY[:...tags]::text[])', {
        tags: filters.tags,
      });
    }

    if (filters.gender) {
      query.andWhere('animal.gender = :gender', {
        gender: filters.gender,
      });
    }

    if (
      filters.latitude !== undefined &&
      filters.longitude !== undefined &&
      filters.radiusMeters !== undefined
    ) {
      const { latitude, longitude, radiusMeters } = filters;

      const searchPoint = `
        ST_SetSRID(
          ST_MakePoint(:longitude, :latitude),
          4326
        )::geography
      `;

      const animalPoint = `
        ST_SetSRID(
          ST_MakePoint(animal.locationLon, animal.locationLat),
          4326
        )::geography
      `;

      query.andWhere(
        `
          ST_DWithin(
          ${animalPoint},
          ${searchPoint},
          :radiusMeters
        )`,
        {
          latitude,
          longitude,
          radiusMeters,
        },
      );
    }

    const { page, limit } = filters;

    query
      .orderBy('animal.id', 'ASC')
      .skip((page - 1) * limit)
      .take(limit);

    const [animals, total] = await query.getManyAndCount();

    return {
      animals: animals.map(toListItemAnimalResponse),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: number): Promise<AnimalResponse> {
    const animal = await this.animalRepository.findOne({
      where: { id },
      relations: {
        organization: true,
      },
    });
    if (!animal || animal.deleted) {
      throw new NotFoundException(`Animal ${id} introuvable`);
    }

    return toAnimalResponse(animal);
  }

  async updateOne(
    animalId: number,
    organizationId: number,
    updateAnimalDto: UpdateAnimalDto,
    files?: Express.Multer.File[],
  ): Promise<TCreateAnimalResponse> {
    const existingAnimal = await this.animalRepository.findOne({
      where: {
        id: animalId,
        organization: {
          id: organizationId,
        },
      },
    });

    if (!existingAnimal) {
      throw new NotFoundException('Animal introuvable');
    }

    const filesToUpload = files ?? [];

    const { imageOrder, ...animalData } = updateAnimalDto;

    const existingImages = existingAnimal.images;

    validateImageOrder(imageOrder, existingAnimal.images, filesToUpload, 5);

    const { images: updatedImages, failedUploadsCount } =
      await this.cloudinaryService.updateImages(
        imageOrder,
        existingImages,
        filesToUpload,
        `fluffic/organizations/${organizationId}/animals/${animalId}`,
      );

    const existingPublicIds = existingImages.map((image) => image.publicId);

    const newImages = updatedImages.filter(
      (image) => !existingPublicIds.includes(image.publicId),
    );

    const updatedPublicIds = updatedImages.map((image) => image.publicId);

    const imagesToDelete = existingImages.filter(
      (image) => !updatedPublicIds.includes(image.publicId),
    );

    Object.assign(existingAnimal, animalData);
    existingAnimal.images = updatedImages;

    let updatedAnimal: Animal;

    try {
      updatedAnimal = await this.animalRepository.save(existingAnimal);
    } catch (error) {
      await Promise.allSettled(
        newImages.map((image) =>
          this.cloudinaryService.deleteImage(image.publicId),
        ),
      );

      throw error;
    }

    await Promise.allSettled(
      imagesToDelete.map((image) =>
        this.cloudinaryService.deleteImage(image.publicId),
      ),
    );

    return {
      animal: updatedAnimal,
      failedUploadsCount,
    };
  }
}
