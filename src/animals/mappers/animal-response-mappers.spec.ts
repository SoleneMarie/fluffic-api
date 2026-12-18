import { Animal } from '../entities/animal.entity';
import {
  toAnimalResponse,
  toListItemAnimalResponse,
} from './animal-response.mappers';

describe('toAnimalResponse', () => {
  const animal = {
    id: 'animal-123',
    name: 'Biscotte',
    description: 'Un lapin très gentil',
    images: [],
    species: 'RABBIT',
    gender: 'FEMALE',
    dateOfBirth: '2024-06-15',
    tags: [],
    vaccinated: true,
    sterilized: true,
    adoptionFee: 100,
    adopted: false,
    organization: {
      id: 'organization-123',
      name: 'Les Grandes Oreilles',
    },
    location: {
      city: 'Toulon',
      postalCode: '83000',
    },
    profile: null,
  } as unknown as Animal;

  it('should map an animal to its response', () => {
    const result = toAnimalResponse(animal);

    expect(result).toEqual({
      id: 'animal-123',
      name: 'Biscotte',
      description: 'Un lapin très gentil',
      images: [],
      species: 'RABBIT',
      gender: 'FEMALE',
      dateOfBirth: '2024-06-15',
      tags: [],
      vaccinated: true,
      sterilized: true,
      adoptionFee: 100,
      adopted: false,
      organization: {
        id: 'organization-123',
        name: 'Les Grandes Oreilles',
      },
      location: {
        city: 'Toulon',
        postalCode: '83000',
      },
      profile: null,
    });
  });
});

describe('toListItemAnimalResponse', () => {
  const animal = {
    id: 'animal-123',
    name: 'Biscotte',
    description: 'Un lapin très gentil',
    images: [],
    species: 'RABBIT',
    gender: 'FEMALE',
    dateOfBirth: '2024-06-15',
    tags: [],
    vaccinated: true,
    sterilized: true,
    adoptionFee: 100,
    adopted: false,
    organization: {
      id: 'organization-123',
      name: 'Les Grandes Oreilles',
    },
    location: {
      city: 'Toulon',
      postalCode: '83000',
    },
    profile: null,
  } as unknown as Animal;

  it('should map an animal to its list item response', () => {
    const result = toListItemAnimalResponse(animal);

    expect(result).toEqual({
      id: 'animal-123',
      name: 'Biscotte',
      images: [],
      species: 'RABBIT',
      gender: 'FEMALE',
      dateOfBirth: '2024-06-15',
      location: {
        city: 'Toulon',
        postalCode: '83000',
      },
      tags: [],
    });
  });
});
