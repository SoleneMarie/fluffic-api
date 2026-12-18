import { TCloudinaryImage } from '../../cloudinary/types/cloudinary-image-type';
import {
  AnimalGenders,
  AnimalSpecies,
  AnimalTags,
} from '../../enums/animals-enums';
import { TAnimalLocation } from './animal-response.model';

export class AnimalListItemResponse {
  id: number;
  name: string;
  images: TCloudinaryImage[];
  species: AnimalSpecies;
  gender: AnimalGenders;
  dateOfBirth: Date;
  location: TAnimalLocation;
  tags: AnimalTags[];
  compatibilityScore?: number;
}
