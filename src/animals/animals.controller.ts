import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';

import { imageUploadInterceptor } from '../common/interceptors/image-upload.interceptor';
import { AnimalsService } from './animals.service';
import { CreateAnimalDto } from './dto/create-animal/create-animal.dto';
import { SearchAnimalsDto } from './dto/search-animal/search-animals.dto';
import { UpdateAnimalDto } from './dto/update-animal/update-animal.dto';
import { AnimalResponse } from './models/animal-response.model';
import { PaginatedAnimals } from './models/paginated-animals.model';
import { TCreateAnimalResponse } from './types';

@Controller('animals')
export class AnimalsController {
  constructor(private readonly animalsService: AnimalsService) {}

  @Post()
  @UseInterceptors(imageUploadInterceptor())
  create(
    @Body() createAnimalDto: CreateAnimalDto,
    @UploadedFiles() files: Express.Multer.File[],
  ): Promise<TCreateAnimalResponse> {
    return this.animalsService.create(createAnimalDto, files, 1);
  }

  @Get()
  findAll(@Query() filters: SearchAnimalsDto): Promise<PaginatedAnimals> {
    return this.animalsService.findAll(filters);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): Promise<AnimalResponse> {
    return this.animalsService.findOne(id);
  }

  @Patch(':id')
  @UseInterceptors(imageUploadInterceptor())
  updateOne(
    @Param('id', ParseIntPipe) animalId: number,
    @Body() updateAnimalDto: UpdateAnimalDto,
    @UploadedFiles() files?: Express.Multer.File[],
  ): Promise<TCreateAnimalResponse> {
    return this.animalsService.updateOne(animalId, 1, updateAnimalDto, files);
  }
}
