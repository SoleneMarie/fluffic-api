import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import { AnimalsController } from './animals.controller';
import { AnimalsService } from './animals.service';
import { CreateAnimalDto } from './dto/create-animal/create-animal.dto';
import { SearchAnimalsDto } from './dto/search-animal/search-animals.dto';
import { UpdateAnimalDto } from './dto/update-animal/update-animal.dto';
import { Animal } from './entities/animal.entity';

describe('AnimalsController', () => {
  let controller: AnimalsController;

  const mockAnimalsService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    updateOne: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AnimalsController],
      providers: [
        {
          provide: AnimalsService,
          useValue: mockAnimalsService,
        },
      ],
    }).compile();

    controller = module.get<AnimalsController>(AnimalsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should return all animals', async () => {
    const animals = [
      { id: 1, name: 'Poupette' },
      { id: 2, name: 'Flocky' },
    ] as Animal[];

    mockAnimalsService.findAll.mockResolvedValue(animals);
    const result = await controller.findAll(new SearchAnimalsDto());

    expect(mockAnimalsService.findAll).toHaveBeenCalledTimes(1);
    expect(result).toEqual(animals);
  });

  it('should return an animal by its id', async () => {
    const animal = { id: 1, name: 'Poupette' } as Animal;

    mockAnimalsService.findOne.mockResolvedValue(animal);
    const result = await controller.findOne(1);

    expect(mockAnimalsService.findOne).toHaveBeenCalledWith(1);
    expect(result).toEqual(animal);
  });

  it('should throw a notFoundException error if no animal is found', async () => {
    mockAnimalsService.findOne.mockRejectedValue(
      new NotFoundException('Animal 42 introuvable'),
    );
    const result = controller.findOne(42);

    expect(mockAnimalsService.findOne).toHaveBeenCalledWith(42);
    await expect(result).rejects.toThrow(NotFoundException);
  });

  it('should create an animal', async () => {
    const createAnimalDto = {
      name: 'Poupette',
      description: 'Une adorable lapine',
    } as CreateAnimalDto;

    const animal = {
      id: 1,
      name: 'Poupette',
      description: 'Une adorable lapine',
      adopted: false,
      deleted: false,
      organization: { id: 1 },
    } as Animal;

    mockAnimalsService.create.mockResolvedValue(animal);

    const result = await controller.create(createAnimalDto, []);

    expect(mockAnimalsService.create).toHaveBeenCalledWith(
      createAnimalDto,
      [],
      1,
    );
    expect(result).toEqual(animal);
  });

  it('should pass uploaded images to the service when creating an animal', async () => {
    const createAnimalDto = {
      name: 'Poupette',
      description: 'Une adorable lapine',
    } as CreateAnimalDto;

    const files = [
      { originalname: 'photo1.jpg' },
      { originalname: 'photo2.jpg' },
    ] as Express.Multer.File[];

    const animal = {
      id: 1,
      name: 'Poupette',
    } as Animal;

    const response = {
      animal,
      failedUploadsCount: 0,
    };

    mockAnimalsService.create.mockResolvedValue(response);

    const result = await controller.create(createAnimalDto, files);

    expect(mockAnimalsService.create).toHaveBeenCalledWith(
      createAnimalDto,
      files,
      1,
    );

    expect(result).toEqual(response);
  });

  it('should update an animal', async () => {
    const animalId = 1;

    const updateAnimalDto = {
      name: 'Poupette updated',
      description: 'Une lapine encore plus adorable',
    } as UpdateAnimalDto;

    const animal = {
      id: animalId,
      name: 'Poupette updated',
      description: 'Une lapine encore plus adorable',
    } as Animal;

    const response = {
      animal,
      failedUploadsCount: 0,
    };

    mockAnimalsService.updateOne.mockResolvedValue(response);

    const result = await controller.updateOne(animalId, updateAnimalDto);

    expect(mockAnimalsService.updateOne).toHaveBeenCalledTimes(1);
    expect(mockAnimalsService.updateOne).toHaveBeenCalledWith(
      animalId,
      1,
      updateAnimalDto,
      undefined,
    );

    expect(result).toEqual(response);
  });

  it('should pass uploaded images to the service when updating an animal', async () => {
    const animalId = 1;

    const updateAnimalDto = {
      name: 'Poupette updated',
      imageOrder: [
        {
          type: 'new',
          fileIndex: 0,
        },
      ],
    } as UpdateAnimalDto;

    const files = [{ originalname: 'new-photo.jpg' }] as Express.Multer.File[];

    const animal = {
      id: animalId,
      name: 'Poupette updated',
    } as Animal;

    const response = {
      animal,
      failedUploadsCount: 0,
    };

    mockAnimalsService.updateOne.mockResolvedValue(response);

    const result = await controller.updateOne(animalId, updateAnimalDto, files);

    expect(mockAnimalsService.updateOne).toHaveBeenCalledWith(
      animalId,
      1,
      updateAnimalDto,
      files,
    );

    expect(result).toEqual(response);
  });

  it('should propagate service errors when updating an animal', async () => {
    const animalId = 424242;

    const updateAnimalDto = {
      name: 'Poupette updated',
    } as UpdateAnimalDto;

    mockAnimalsService.updateOne.mockRejectedValue(
      new NotFoundException('Animal introuvable'),
    );

    await expect(
      controller.updateOne(animalId, updateAnimalDto),
    ).rejects.toThrow(NotFoundException);

    expect(mockAnimalsService.updateOne).toHaveBeenCalledWith(
      animalId,
      1,
      updateAnimalDto,
      undefined,
    );
  });
});
