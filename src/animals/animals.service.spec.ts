import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';

import { CloudinaryService } from '../cloudinary/cloudinary.service';
import { TCloudinaryImage } from '../cloudinary/types/cloudinary-image-type';
import {
  AnimalGenders,
  AnimalSpecies,
  AnimalTags,
} from '../enums/animals-enums';
import { Organization } from '../organizations/entities/organization.entity';
import { AnimalsService } from './animals.service';
import { CreateAnimalDto } from './dto/create-animal/create-animal.dto';
import { UpdateAnimalDto } from './dto/update-animal/update-animal.dto';
import { Animal } from './entities/animal.entity';
import {
  toAnimalResponse,
  toListItemAnimalResponse,
} from './mappers/animal-response.mappers';

describe('AnimalsService', () => {
  let service: AnimalsService;

  const mockAnimalRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    findOneBy: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockOrganizationRepository = {
    findOneBy: jest.fn(),
  };

  const mockQueryBuilder = {
    leftJoinAndSelect: jest.fn(),
    andWhere: jest.fn(),
    orderBy: jest.fn(),
    skip: jest.fn(),
    take: jest.fn(),
    getManyAndCount: jest.fn(),
  };

  const mockCloudinaryService = {
    uploadImage: jest.fn(),
    updateImages: jest.fn(),
    deleteImage: jest.fn(),
  };

  const filters = {
    page: 1,
    limit: 10,
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    mockQueryBuilder.leftJoinAndSelect.mockReturnThis();
    mockQueryBuilder.andWhere.mockReturnThis();
    mockQueryBuilder.orderBy.mockReturnThis();
    mockQueryBuilder.skip.mockReturnThis();
    mockQueryBuilder.take.mockReturnThis();

    mockAnimalRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AnimalsService,
        {
          provide: getRepositoryToken(Animal),
          useValue: mockAnimalRepository,
        },
        {
          provide: getRepositoryToken(Organization),
          useValue: mockOrganizationRepository,
        },
        {
          provide: CloudinaryService,
          useValue: mockCloudinaryService,
        },
      ],
    }).compile();

    service = module.get<AnimalsService>(AnimalsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return all animals', async () => {
    const organization = {
      id: 1,
      name: 'Les Grandes Oreilles',
    } as Organization;

    const animals = [
      { id: 1, name: 'Poupette', organization },
      { id: 2, name: 'Oslo', organization },
    ] as Animal[];

    mockQueryBuilder.getManyAndCount.mockResolvedValue([animals, 2]);

    const result = await service.findAll({
      page: 1,
      limit: 10,
    });

    expect(mockAnimalRepository.createQueryBuilder).toHaveBeenCalledWith(
      'animal',
    );

    expect(mockQueryBuilder.getManyAndCount).toHaveBeenCalledTimes(1);

    expect(result).toEqual({
      animals: animals.map(toListItemAnimalResponse),
      meta: {
        total: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
      },
    });
  });

  it('should use default pagination when no filters are provided', async () => {
    mockQueryBuilder.getManyAndCount.mockResolvedValue([[], 0]);

    await service.findAll({
      page: 1,
      limit: 10,
    });

    expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
      'animal.deleted = :deleted',
      { deleted: false },
    );

    expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith('animal.id', 'ASC');
    expect(mockQueryBuilder.skip).toHaveBeenCalledWith(0);
    expect(mockQueryBuilder.take).toHaveBeenCalledWith(10);

    expect(mockQueryBuilder.getManyAndCount).toHaveBeenCalledTimes(1);
  });

  it('should filter animals by species', async () => {
    const filters = {
      page: 1,
      limit: 10,
      species: [AnimalSpecies.CAT, AnimalSpecies.RABBIT],
    };

    mockQueryBuilder.getManyAndCount.mockResolvedValue([[], 0]);

    await service.findAll(filters);

    expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
      'animal.species IN (:...species)',
      {
        species: filters.species,
      },
    );
  });

  it('should filter animals by tags', async () => {
    const filters = {
      page: 1,
      limit: 10,
      tags: [AnimalTags.CALM, AnimalTags.CUDDLY],
    };

    mockQueryBuilder.getManyAndCount.mockResolvedValue([[], 0]);

    await service.findAll(filters);

    expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
      'jsonb_exists_any(animal.tags, ARRAY[:...tags]::text[])',
      {
        tags: filters.tags,
      },
    );
  });

  it('should filter animals by gender', async () => {
    const filters = {
      page: 1,
      limit: 10,
      gender: AnimalGenders.FEMALE,
    };

    mockQueryBuilder.getManyAndCount.mockResolvedValue([[], 0]);

    await service.findAll(filters);

    expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
      'animal.gender = :gender',
      {
        gender: filters.gender,
      },
    );
  });

  it('should filter animals by geographic radius', async () => {
    const filters = {
      page: 1,
      limit: 10,
      latitude: 43.1242,
      longitude: 5.928,
      radiusMeters: 10000,
    };

    mockQueryBuilder.getManyAndCount.mockResolvedValue([[], 0]);

    await service.findAll(filters);

    expect(mockQueryBuilder.andWhere).toHaveBeenCalledTimes(2);

    const [condition, parameters] = mockQueryBuilder.andWhere.mock.calls[1];

    expect(condition).toContain('ST_DWithin');

    expect(parameters).toEqual({
      latitude: filters.latitude,
      longitude: filters.longitude,
      radiusMeters: filters.radiusMeters,
    });
  });

  it('should combine multiple filters', async () => {
    const filters = {
      page: 1,
      limit: 10,
      species: [AnimalSpecies.CAT],
      tags: [AnimalTags.CALM],
      gender: AnimalGenders.FEMALE,
      latitude: 43.1242,
      longitude: 5.928,
      radiusMeters: 10000,
    };

    mockQueryBuilder.getManyAndCount.mockResolvedValue([[], 0]);

    await service.findAll(filters);

    expect(mockQueryBuilder.andWhere).toHaveBeenCalledTimes(5);
    expect(mockQueryBuilder.getManyAndCount).toHaveBeenCalledTimes(1);
  });

  it('should paginate animals correctly', async () => {
    mockQueryBuilder.getManyAndCount.mockResolvedValue([[], 25]);

    const result = await service.findAll({
      page: 3,
      limit: 10,
    });

    expect(mockQueryBuilder.skip).toHaveBeenCalledWith(20);
    expect(mockQueryBuilder.take).toHaveBeenCalledWith(10);

    expect(result.meta).toEqual({
      total: 25,
      page: 3,
      limit: 10,
      totalPages: 3,
    });
  });

  it('should return an animal by its id', async () => {
    const animal = {
      id: 2,
      name: 'Oslo',
      organization: {
        id: 1,
        name: 'Les Grandes Oreilles',
      },
    } as Animal;

    mockAnimalRepository.findOne.mockResolvedValue(animal);

    const result = await service.findOne(2);

    expect(mockAnimalRepository.findOne).toHaveBeenCalledWith({
      where: { id: 2 },
      relations: {
        organization: true,
      },
    });

    expect(result).toEqual(toAnimalResponse(animal));
  });

  it('should throw a notFoundException error if no animal is found', async () => {
    mockAnimalRepository.findOne.mockResolvedValue(null);

    await expect(service.findOne(42)).rejects.toThrow(NotFoundException);

    expect(mockAnimalRepository.findOne).toHaveBeenCalledWith({
      where: { id: 42 },
      relations: {
        organization: true,
      },
    });
  });
  it('should create an animal', async () => {
    const createAnimalDto = {
      name: 'Poupette',
      description: 'Une adorable lapine',
    };

    const organizationId = 1;

    const organization = {
      id: organizationId,
      name: 'Les Grandes Oreilles',
    } as Organization;

    const animal = {
      id: 1,
      name: 'Poupette',
      description: 'Une adorable lapine',
      adopted: false,
      deleted: false,
      organization,
    } as Animal;

    mockOrganizationRepository.findOneBy.mockResolvedValue(organization);
    mockAnimalRepository.create.mockReturnValue(animal);
    mockAnimalRepository.save.mockResolvedValue(animal);

    const result = await service.create(
      createAnimalDto as CreateAnimalDto,
      [],
      organizationId,
    );

    expect(mockOrganizationRepository.findOneBy).toHaveBeenCalledWith({
      id: organizationId,
    });

    expect(mockAnimalRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        ...createAnimalDto,
        adopted: false,
        deleted: false,
        organization,
      }),
    );

    expect(mockAnimalRepository.save).toHaveBeenCalledTimes(2);

    expect(mockAnimalRepository.save).toHaveBeenNthCalledWith(1, animal);
    expect(mockAnimalRepository.save).toHaveBeenNthCalledWith(2, animal);

    expect(mockCloudinaryService.uploadImage).not.toHaveBeenCalled();

    expect(result).toEqual({
      animal,
      failedUploadsCount: 0,
    });
  });

  it('should create an animal with images', async () => {
    const createAnimalDto = {
      name: 'Poupette',
      description: 'Une adorable lapine',
    } as CreateAnimalDto;

    const organizationId = 1;

    const organization = {
      id: organizationId,
      name: 'Les Grandes Oreilles',
    } as Organization;

    const animal = {
      id: 1,
      name: 'Poupette',
      description: 'Une adorable lapine',
      adopted: false,
      deleted: false,
      organization,
    } as Animal;

    const file = {
      buffer: Buffer.from('fake image'),
    } as Express.Multer.File;

    const uploadedImage = {
      url: 'https://res.cloudinary.com/test/image.jpg',
      publicId: 'fluffic/organizations/1/animals/1/image',
    };

    mockOrganizationRepository.findOneBy.mockResolvedValue(organization);
    mockAnimalRepository.create.mockReturnValue(animal);
    mockAnimalRepository.save.mockResolvedValue(animal);
    mockCloudinaryService.uploadImage.mockResolvedValue(uploadedImage);

    const result = await service.create(
      createAnimalDto,
      [file],
      organizationId,
    );

    expect(mockCloudinaryService.uploadImage).toHaveBeenCalledWith(
      file,
      'fluffic/organizations/1/animals/1',
    );

    expect(mockAnimalRepository.save).toHaveBeenCalledTimes(2);

    expect(result.animal).toMatchObject({
      id: animal.id,
      name: animal.name,
      description: animal.description,
      images: [uploadedImage],
    });
  });

  it('should create an animal even if an image upload fails', async () => {
    const createAnimalDto = {
      name: 'Poupette',
      description: 'Une adorable lapine',
    } as CreateAnimalDto;

    const organizationId = 1;

    const organization = {
      id: organizationId,
      name: 'Les Grandes Oreilles',
    } as Organization;

    const animal = {
      id: 1,
      name: 'Poupette',
      description: 'Une adorable lapine',
      adopted: false,
      deleted: false,
      organization,
    } as Animal;

    const file = {
      buffer: Buffer.from('fake image'),
    } as Express.Multer.File;

    mockOrganizationRepository.findOneBy.mockResolvedValue(organization);
    mockAnimalRepository.create.mockReturnValue(animal);
    mockAnimalRepository.save.mockResolvedValue(animal);

    mockCloudinaryService.uploadImage.mockRejectedValueOnce(
      new Error('Cloudinary upload failed'),
    );

    const result = await service.create(
      createAnimalDto,
      [file],
      organizationId,
    );

    expect(mockCloudinaryService.uploadImage).toHaveBeenCalledWith(
      file,
      'fluffic/organizations/1/animals/1',
    );

    expect(mockAnimalRepository.save).toHaveBeenCalledTimes(2);

    expect(result.animal).toMatchObject({
      id: animal.id,
      name: animal.name,
      description: animal.description,
      images: [],
    });

    expect(result.failedUploadsCount).toBe(1);
    expect(mockCloudinaryService.deleteImage).not.toHaveBeenCalled();
  });

  it('should delete uploaded images if saving the animal images fails', async () => {
    const createAnimalDto = {
      name: 'Poupette',
      description: 'Une adorable lapine',
    } as CreateAnimalDto;

    const organizationId = 1;

    const organization = {
      id: organizationId,
      name: 'Les Grandes Oreilles',
    } as Organization;

    const animal = {
      id: 1,
      name: 'Poupette',
      description: 'Une adorable lapine',
      adopted: false,
      deleted: false,
      organization,
    } as Animal;

    const file = {
      buffer: Buffer.from('fake image'),
    } as Express.Multer.File;

    const uploadedImage = {
      url: 'https://res.cloudinary.com/test/image.jpg',
      publicId: 'fluffic/organizations/1/animals/1/image',
    };

    const databaseError = new Error('Database save failed');

    mockOrganizationRepository.findOneBy.mockResolvedValue(organization);
    mockAnimalRepository.create.mockReturnValue(animal);

    mockAnimalRepository.save
      .mockResolvedValueOnce(animal)
      .mockRejectedValueOnce(databaseError);

    mockCloudinaryService.uploadImage.mockResolvedValue(uploadedImage);
    mockCloudinaryService.deleteImage.mockResolvedValue(undefined);

    await expect(
      service.create(createAnimalDto, [file], organizationId),
    ).rejects.toThrow(databaseError);

    expect(mockCloudinaryService.uploadImage).toHaveBeenCalledWith(
      file,
      'fluffic/organizations/1/animals/1',
    );

    expect(mockAnimalRepository.save).toHaveBeenCalledTimes(2);

    expect(mockCloudinaryService.deleteImage).toHaveBeenCalledWith(
      uploadedImage.publicId,
    );
  });

  it('should throw NotFoundException if organization does not exist', async () => {
    const createAnimalDto = {
      name: 'Poupette',
      description: 'Une adorable lapine',
    } as CreateAnimalDto;

    mockOrganizationRepository.findOneBy.mockResolvedValue(null);

    await expect(service.create(createAnimalDto, [], 999)).rejects.toThrow(
      NotFoundException,
    );

    expect(mockAnimalRepository.create).not.toHaveBeenCalled();
    expect(mockAnimalRepository.save).not.toHaveBeenCalled();
  });

  describe('updateOne', () => {
    const organizationId = 1;
    const animalId = 1;

    const imageA: TCloudinaryImage = {
      url: 'https://cloudinary.test/image-a.jpg',
      publicId: 'folder/image-a',
    };

    const imageB: TCloudinaryImage = {
      url: 'https://cloudinary.test/image-b.jpg',
      publicId: 'folder/image-b',
    };

    const newImage: TCloudinaryImage = {
      url: 'https://cloudinary.test/image-c.jpg',
      publicId: 'folder/image-c',
    };

    const createExistingAnimal = (): Animal =>
      ({
        id: animalId,
        name: 'Luna',
        images: [imageA, imageB],
      }) as Animal;

    it('should throw NotFoundException if animal does not exist', async () => {
      mockAnimalRepository.findOne.mockResolvedValue(null);

      await expect(
        service.updateOne(animalId, organizationId, {} as UpdateAnimalDto),
      ).rejects.toThrow(NotFoundException);

      expect(mockAnimalRepository.save).not.toHaveBeenCalled();
      expect(mockCloudinaryService.updateImages).not.toHaveBeenCalled();
    });

    it('should update an animal and delete images no longer referenced', async () => {
      const updateAnimalDto = {
        name: 'Luna updated',
        imageOrder: [
          {
            type: 'existing',
            publicId: imageA.publicId,
          },
        ],
      } as UpdateAnimalDto;

      mockAnimalRepository.findOne.mockResolvedValue(createExistingAnimal());

      mockCloudinaryService.updateImages.mockResolvedValue({
        images: [imageA],
        failedUploadsCount: 0,
      });

      mockAnimalRepository.save.mockResolvedValue(createExistingAnimal());
      mockCloudinaryService.deleteImage.mockResolvedValue(undefined);

      const result = await service.updateOne(
        animalId,
        organizationId,
        updateAnimalDto,
      );

      expect(mockAnimalRepository.findOne).toHaveBeenCalledWith({
        where: {
          id: animalId,
          organization: {
            id: organizationId,
          },
        },
      });

      expect(mockCloudinaryService.updateImages).toHaveBeenCalledWith(
        updateAnimalDto.imageOrder,
        [imageA, imageB],
        [],
        `fluffic/organizations/${organizationId}/animals/${animalId}`,
      );

      expect(mockAnimalRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          id: animalId,
          name: 'Luna updated',
          images: [imageA],
        }),
      );

      expect(mockCloudinaryService.deleteImage).toHaveBeenCalledTimes(1);
      expect(mockCloudinaryService.deleteImage).toHaveBeenCalledWith(
        imageB.publicId,
      );

      expect(result).toEqual({
        animal: createExistingAnimal(),
        failedUploadsCount: 0,
      });
    });

    it('should delete newly uploaded images if saving the animal fails', async () => {
      const file = {
        buffer: Buffer.from('fake image'),
      } as Express.Multer.File;

      const updateAnimalDto = {
        imageOrder: [
          {
            type: 'new',
            fileIndex: 0,
          },
        ],
      } as UpdateAnimalDto;

      const databaseError = new Error('Database save failed');

      mockAnimalRepository.findOne.mockResolvedValue(createExistingAnimal());

      mockCloudinaryService.updateImages.mockResolvedValue({
        images: [newImage],
        failedUploadsCount: 0,
      });

      mockAnimalRepository.save.mockRejectedValue(databaseError);
      mockCloudinaryService.deleteImage.mockResolvedValue(undefined);

      await expect(
        service.updateOne(animalId, organizationId, updateAnimalDto, [file]),
      ).rejects.toThrow(databaseError);

      expect(mockCloudinaryService.updateImages).toHaveBeenCalledWith(
        updateAnimalDto.imageOrder,
        [imageA, imageB],
        [file],
        `fluffic/organizations/${organizationId}/animals/${animalId}`,
      );

      // La nouvelle image doit être supprimée de Cloudinary.
      expect(mockCloudinaryService.deleteImage).toHaveBeenCalledWith(
        newImage.publicId,
      );

      // Les anciennes images ne doivent pas être supprimées.
      expect(mockCloudinaryService.deleteImage).toHaveBeenCalledTimes(1);
    });

    it('should keep existing images if imageOrder is undefined', async () => {
      const updateAnimalDto = {
        name: 'Luna updated',
      } as UpdateAnimalDto;

      mockAnimalRepository.findOne.mockResolvedValue(createExistingAnimal());

      mockCloudinaryService.updateImages.mockResolvedValue({
        images: [imageA, imageB],
        failedUploadsCount: 0,
      });

      mockAnimalRepository.save.mockResolvedValue(createExistingAnimal());

      const result = await service.updateOne(
        animalId,
        organizationId,
        updateAnimalDto,
      );

      expect(mockCloudinaryService.updateImages).toHaveBeenCalledWith(
        undefined,
        [imageA, imageB],
        [],
        `fluffic/organizations/${organizationId}/animals/${animalId}`,
      );

      expect(mockCloudinaryService.deleteImage).not.toHaveBeenCalled();

      expect(result).toEqual({
        animal: createExistingAnimal(),
        failedUploadsCount: 0,
      });
    });
  });
});
