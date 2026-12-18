import { Animal } from '../entities/animal.entity';
import { AnimalListItemResponse } from '../models/animal-list-item-response.model';
import { AnimalResponse } from '../models/animal-response.model';

export const toAnimalResponse = (animal: Animal): AnimalResponse => {
  return {
    id: animal.id,
    name: animal.name,
    description: animal.description,
    images: animal.images,
    species: animal.species,
    gender: animal.gender,
    dateOfBirth: animal.dateOfBirth,
    tags: animal.tags,
    vaccinated: animal.vaccinated,
    sterilized: animal.sterilized,
    adoptionFee: animal.adoptionFee,
    adopted: animal.adopted,
    organization: {
      id: animal.organization.id,
      name: animal.organization.name,
    },
    location: animal.location,
    profile: animal.profile,
  };
};

export const toListItemAnimalResponse = (
  animal: Animal,
): AnimalListItemResponse => {
  return {
    id: animal.id,
    name: animal.name,
    images: animal.images,
    species: animal.species,
    gender: animal.gender,
    dateOfBirth: animal.dateOfBirth,
    location: animal.location,
    tags: animal.tags,
  };
};
