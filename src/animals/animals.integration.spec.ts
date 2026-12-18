import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken, TypeOrmModule } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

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

describe('AnimalsService (integration)', () => {
  let module: TestingModule;
  let animalsService: AnimalsService;
  let animalRepository: Repository<Animal>;
  let organizationRepository: Repository<Organization>;

  const animalData = {
    name: 'Biscotte',
    description: 'Un adorable lapin',
    species: AnimalSpecies.RABBIT,
    gender: AnimalGenders.FEMALE,
    dateOfBirth: new Date('2025-01-15'),
    tags: [AnimalTags.CALM, AnimalTags.CUDDLY],
    vaccinated: true,
    sterilized: false,
    adoptionFee: 100,
    location: {
      city: 'Toulon',
      postalCode: '83000',
      lat: 43.1242,
      lon: 5.928,
    },
    profile: {
      lifestyle: 3,
      energy: 2,
      environment: 3,
      livingSpace: 2,
      budget: 2,
      timeCommitment: 3,
      goodWithChildren: true,
      incompatibleSpecies: [],
    },
  };

  const mockCloudinaryService = {
    uploadImage: jest.fn(),
    updateImages: jest.fn(),
    deleteImage: jest.fn(),
  };

  beforeAll(async () => {
    module = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          envFilePath: '.env.test',
        }),

        TypeOrmModule.forRootAsync({
          inject: [ConfigService],
          useFactory: (configService: ConfigService) => ({
            type: 'postgres',
            host: configService.get<string>('DB_HOST'),
            port: Number(configService.get<string>('DB_PORT')),
            username: configService.get<string>('DB_USER'),
            password: configService.get<string>('DB_PASS'),
            database: configService.get<string>('DB_NAME'),
            autoLoadEntities: true,
            synchronize: true,
          }),
        }),

        TypeOrmModule.forFeature([Animal, Organization]),
      ],
      providers: [
        AnimalsService,
        {
          provide: CloudinaryService,
          useValue: mockCloudinaryService,
        },
      ],
    }).compile();

    animalsService = module.get<AnimalsService>(AnimalsService);

    animalRepository = module.get<Repository<Animal>>(
      getRepositoryToken(Animal),
    );

    organizationRepository = module.get<Repository<Organization>>(
      getRepositoryToken(Organization),
    );
  });

  afterAll(async () => {
    await module.close();
  });

  let organization: Organization;

  beforeEach(async () => {
    jest.clearAllMocks();
    organization = await organizationRepository.save(
      organizationRepository.create({
        name: 'Organisation de test',
      }),
    );
  });

  afterEach(async () => {
    await animalRepository.deleteAll();
    await organizationRepository.deleteAll();
  });

  it('should create an animal and associate it with an organization', async () => {
    const result = await animalsService.create(
      animalData as CreateAnimalDto,
      [],
      organization.id,
    );

    const animal = result.animal;

    expect(animal.id).toBeDefined();
    expect(animal.name).toBe('Biscotte');
    expect(animal.adopted).toBe(false);
    expect(animal.deleted).toBe(false);
    expect(animal.organization.id).toBe(organization.id);

    const savedAnimal = await animalRepository.findOne({
      where: { id: animal.id },
      relations: { organization: true },
    });

    expect(savedAnimal).not.toBeNull();
    expect(savedAnimal?.name).toBe('Biscotte');
    expect(savedAnimal?.organization.id).toBe(organization.id);
  });

  it('should throw NotFoundException if organization does not exist', async () => {
    await expect(
      animalsService.create(animalData as CreateAnimalDto, [], 999),
    ).rejects.toThrow(NotFoundException);

    const animals = await animalRepository.find();

    expect(animals).toHaveLength(0);
  });

  it('should return all animals', async () => {
    const animal1 = animalRepository.create({
      ...animalData,
      adopted: false,
      deleted: false,
      organization,
    });

    const animal2 = animalRepository.create({
      ...animalData,
      name: 'Caramel',
      adopted: false,
      deleted: false,
      organization,
    });

    await animalRepository.save([animal1, animal2]);

    const result = await animalsService.findAll({
      page: 1,
      limit: 10,
    });

    expect(result.animals).toHaveLength(2);
    expect(result.animals.map((animal) => animal.name).sort()).toEqual([
      'Biscotte',
      'Caramel',
    ]);
  });

  it('should return an empty array if no animals exist', async () => {
    const result = await animalsService.findAll({
      page: 1,
      limit: 10,
    });

    expect(result.animals).toEqual([]);
  });

  it('should filter animals by species', async () => {
    const rabbit = animalRepository.create({
      ...animalData,
      name: 'Biscotte',
      adopted: false,
      deleted: false,
      organization,
    });

    const cat = animalRepository.create({
      ...animalData,
      name: 'Minette',
      species: AnimalSpecies.CAT,
      adopted: false,
      deleted: false,
      organization,
    });

    await animalRepository.save([rabbit, cat]);

    const result = await animalsService.findAll({
      page: 1,
      limit: 10,
      species: [AnimalSpecies.RABBIT],
    });

    expect(result.animals).toHaveLength(1);
    expect(result.animals[0].name).toBe('Biscotte');
  });

  it('should filter animals by tags', async () => {
    const calmRabbit = animalRepository.create({
      ...animalData,
      name: 'Biscotte',
      tags: [AnimalTags.CALM, AnimalTags.CUDDLY],
      adopted: false,
      deleted: false,
      organization,
    });

    const energeticRabbit = animalRepository.create({
      ...animalData,
      name: 'Caramel',
      tags: [AnimalTags.ENERGETIC],
      adopted: false,
      deleted: false,
      organization,
    });

    await animalRepository.save([calmRabbit, energeticRabbit]);

    const result = await animalsService.findAll({
      page: 1,
      limit: 10,
      tags: [AnimalTags.CALM],
    });
    expect(result.animals).toHaveLength(1);
    expect(result.animals[0].name).toBe('Biscotte');
  });

  it('should filter animals by gender', async () => {
    const femaleRabbit = animalRepository.create({
      ...animalData,
      name: 'Biscotte',
      gender: AnimalGenders.FEMALE,
      adopted: false,
      deleted: false,
      organization,
    });

    const maleRabbit = animalRepository.create({
      ...animalData,
      name: 'Caramel',
      gender: AnimalGenders.MALE,
      adopted: false,
      deleted: false,
      organization,
    });

    await animalRepository.save([femaleRabbit, maleRabbit]);

    const result = await animalsService.findAll({
      page: 1,
      limit: 10,
      gender: AnimalGenders.FEMALE,
    });

    expect(result.animals).toHaveLength(1);
    expect(result.animals[0].name).toBe('Biscotte');
  });

  it('should filter animals by geographic radius', async () => {
    const nearbyRabbit = animalRepository.create({
      ...animalData,
      name: 'Biscotte',
      location: {
        city: 'Toulon',
        postalCode: '83000',
        lat: 43.1242,
        lon: 5.928,
      },
      adopted: false,
      deleted: false,
      organization,
    });

    const distantRabbit = animalRepository.create({
      ...animalData,
      name: 'Caramel',
      location: {
        city: 'Marseille',
        postalCode: '13000',
        lat: 43.2965,
        lon: 5.3698,
      },
      adopted: false,
      deleted: false,
      organization,
    });

    await animalRepository.save([nearbyRabbit, distantRabbit]);

    const result = await animalsService.findAll({
      page: 1,
      limit: 10,
      latitude: 43.1242,
      longitude: 5.928,
      radiusMeters: 1000,
    });

    expect(result.animals).toHaveLength(1);
    expect(result.animals[0].name).toBe('Biscotte');
  });

  it('should return an animal by id', async () => {
    const animal = animalRepository.create({
      ...animalData,
      adopted: false,
      deleted: false,
      organization,
    });

    const savedAnimal = await animalRepository.save(animal);

    const result = await animalsService.findOne(savedAnimal.id);

    expect(result.id).toBe(savedAnimal.id);
    expect(result.name).toBe('Biscotte');
  });

  it('should throw NotFoundException if animal does not exist', async () => {
    await expect(animalsService.findOne(999)).rejects.toThrow(
      NotFoundException,
    );
  });

  describe('updateOne', () => {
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

    const createAnimalWithImages = async (
      images: TCloudinaryImage[] = [],
    ): Promise<Animal> => {
      const animal = animalRepository.create({
        ...animalData,
        images,
        adopted: false,
        deleted: false,
        organization,
      });

      return animalRepository.save(animal);
    };

    it('should update an animal without modifying its images', async () => {
      const animal = await createAnimalWithImages([imageA]);

      const updateAnimalDto = {
        name: 'Biscotte updated',
        description: 'Une lapine adorable et câline',
      } as UpdateAnimalDto;

      mockCloudinaryService.updateImages.mockResolvedValue({
        images: [imageA],
        failedUploadsCount: 0,
      });

      const result = await animalsService.updateOne(
        animal.id,
        organization.id,
        updateAnimalDto,
      );

      const updatedAnimal = await animalRepository.findOneBy({
        id: animal.id,
      });

      expect(updatedAnimal).not.toBeNull();
      expect(updatedAnimal?.name).toBe('Biscotte updated');
      expect(updatedAnimal?.description).toBe('Une lapine adorable et câline');
      expect(updatedAnimal?.images).toEqual([imageA]);

      expect(result.failedUploadsCount).toBe(0);
      expect(mockCloudinaryService.updateImages).toHaveBeenCalledWith(
        undefined,
        [imageA],
        [],
        `fluffic/organizations/${organization.id}/animals/${animal.id}`,
      );
    });

    it('should remove an existing image', async () => {
      const animal = await createAnimalWithImages([imageA, imageB]);

      const updateAnimalDto = {
        imageOrder: [
          {
            type: 'existing',
            publicId: imageA.publicId,
          },
        ],
      } as UpdateAnimalDto;

      mockCloudinaryService.updateImages.mockResolvedValue({
        images: [imageA],
        failedUploadsCount: 0,
      });

      mockCloudinaryService.deleteImage.mockResolvedValue(undefined);

      const result = await animalsService.updateOne(
        animal.id,
        organization.id,
        updateAnimalDto,
      );

      const updatedAnimal = await animalRepository.findOneBy({
        id: animal.id,
      });

      expect(updatedAnimal?.images).toEqual([imageA]);

      expect(mockCloudinaryService.deleteImage).toHaveBeenCalledTimes(1);
      expect(mockCloudinaryService.deleteImage).toHaveBeenCalledWith(
        imageB.publicId,
      );

      expect(result.failedUploadsCount).toBe(0);
    });

    it('should add a new image', async () => {
      const animal = await createAnimalWithImages([imageA]);

      const file = {
        originalname: 'image-c.jpg',
        buffer: Buffer.from('fake image'),
      } as Express.Multer.File;

      const updateAnimalDto = {
        imageOrder: [
          {
            type: 'existing',
            publicId: imageA.publicId,
          },
          {
            type: 'new',
            fileIndex: 0,
          },
        ],
      } as UpdateAnimalDto;

      mockCloudinaryService.updateImages.mockResolvedValue({
        images: [imageA, newImage],
        failedUploadsCount: 0,
      });

      const result = await animalsService.updateOne(
        animal.id,
        organization.id,
        updateAnimalDto,
        [file],
      );

      const updatedAnimal = await animalRepository.findOneBy({
        id: animal.id,
      });

      expect(updatedAnimal?.images).toEqual([imageA, newImage]);

      expect(mockCloudinaryService.updateImages).toHaveBeenCalledWith(
        updateAnimalDto.imageOrder,
        [imageA],
        [file],
        `fluffic/organizations/${organization.id}/animals/${animal.id}`,
      );

      expect(mockCloudinaryService.deleteImage).not.toHaveBeenCalled();
      expect(result.failedUploadsCount).toBe(0);
    });

    it('should throw NotFoundException if animal does not exist', async () => {
      await expect(
        animalsService.updateOne(999, organization.id, {} as UpdateAnimalDto),
      ).rejects.toThrow(NotFoundException);

      expect(mockCloudinaryService.updateImages).not.toHaveBeenCalled();
    });

    it('should throw NotFoundException if animal belongs to another organization', async () => {
      const animal = await createAnimalWithImages();

      await expect(
        animalsService.updateOne(animal.id, 999, {
          name: 'Unauthorized update',
        } as UpdateAnimalDto),
      ).rejects.toThrow(NotFoundException);

      const unchangedAnimal = await animalRepository.findOneBy({
        id: animal.id,
      });

      expect(unchangedAnimal?.name).toBe(animalData.name);
      expect(mockCloudinaryService.updateImages).not.toHaveBeenCalled();
    });

    it('should reject new files if imageOrder is undefined', async () => {
      const animal = await createAnimalWithImages([imageA]);

      const file = {
        originalname: 'new-image.jpg',
        buffer: Buffer.from('fake image'),
      } as Express.Multer.File;

      await expect(
        animalsService.updateOne(
          animal.id,
          organization.id,
          {} as UpdateAnimalDto,
          [file],
        ),
      ).rejects.toThrow(BadRequestException);

      expect(mockCloudinaryService.updateImages).not.toHaveBeenCalled();
    });
  });
});
