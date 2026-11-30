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
    andWhere: jest.fn(),
    getMany: jest.fn(),
  };

  const mockCloudinaryService = {
    uploadImage: jest.fn(),
    updateImages: jest.fn(),
    deleteImage: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    mockQueryBuilder.andWhere.mockReturnThis();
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
    const animals = [
      { id: 1, name: 'Poupette' },
      { id: 2, name: 'Oslo' },
    ] as Animal[];

    mockQueryBuilder.getMany.mockResolvedValue(animals);
    const result = await service.findAll({});

    expect(mockAnimalRepository.createQueryBuilder).toHaveBeenCalledWith(
      'animal',
    );
    expect(mockQueryBuilder.getMany).toHaveBeenCalledTimes(1);
    expect(result).toEqual(animals);
  });

  it('should not add any condition when no filters are provided', async () => {
    mockQueryBuilder.getMany.mockResolvedValue([]);

    await service.findAll({});

    expect(mockQueryBuilder.andWhere).not.toHaveBeenCalled();
    expect(mockQueryBuilder.getMany).toHaveBeenCalledTimes(1);
  });

  it('should filter animals by species', async () => {
    const filters = {
      species: [AnimalSpecies.CAT, AnimalSpecies.RABBIT],
    };

    mockQueryBuilder.getMany.mockResolvedValue([]);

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
      tags: [AnimalTags.CALM, AnimalTags.CUDDLY],
    };

    mockQueryBuilder.getMany.mockResolvedValue([]);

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
      gender: AnimalGenders.FEMALE,
    };

    mockQueryBuilder.getMany.mockResolvedValue([]);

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
      latitude: 43.1242,
      longitude: 5.928,
      radiusMeters: 10000,
    };

    mockQueryBuilder.getMany.mockResolvedValue([]);

    await service.findAll(filters);

    expect(mockQueryBuilder.andWhere).toHaveBeenCalledTimes(1);

    const [condition, parameters] = mockQueryBuilder.andWhere.mock.calls[0];

    expect(condition).toContain('ST_DWithin');

    expect(parameters).toEqual({
      latitude: filters.latitude,
      longitude: filters.longitude,
      radiusMeters: filters.radiusMeters,
    });
  });

  it('should combine multiple filters', async () => {
    const filters = {
      species: [AnimalSpecies.CAT],
      tags: [AnimalTags.CALM],
      gender: AnimalGenders.FEMALE,
      latitude: 43.1242,
      longitude: 5.928,
      radiusMeters: 10000,
    };

    mockQueryBuilder.getMany.mockResolvedValue([]);

    await service.findAll(filters);

    expect(mockQueryBuilder.andWhere).toHaveBeenCalledTimes(4);
    expect(mockQueryBuilder.getMany).toHaveBeenCalledTimes(1);
  });

  it('should return an animal by its id', async () => {
    const animal = { id: 2, name: 'Oslo' } as Animal;
    mockAnimalRepository.findOneBy.mockResolvedValue(animal);

    const result = await service.findOne(2);

    expect(mockAnimalRepository.findOneBy).toHaveBeenCalledTimes(1);
    expect(mockAnimalRepository.findOneBy).toHaveBeenCalledWith({ id: 2 });
    expect(result).toEqual(animal);
  });

  it('should throw a notFoundException error if no animal is found', async () => {
    mockAnimalRepository.findOneBy.mockResolvedValue(null);
    const result = service.findOne(42);

    expect(mockAnimalRepository.findOneBy).toHaveBeenCalledWith({ id: 42 });
    await expect(result).rejects.toThrow(NotFoundException);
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
