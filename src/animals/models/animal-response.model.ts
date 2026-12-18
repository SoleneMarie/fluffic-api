import type { TCloudinaryImage } from '../../cloudinary/types/cloudinary-image-type';
import {
  AnimalGenders,
  AnimalSpecies,
  AnimalTags,
} from '../../enums/animals-enums';
import {
  BudgetScore,
  EnergyScore,
  EnvironmentScore,
  LifestyleScore,
  LivingSpaceScore,
  TimeCommitmentScore,
} from '../../enums/shared-enums';
import type { OrganizationResponse } from '../../organizations/models/organization-response.model';

export type TAnimalLocation = {
  city: string;
  postalCode: string;
  lat: number;
  lon: number;
};

export type TAnimalProfile = {
  lifestyle: LifestyleScore;
  energy: EnergyScore;
  environment: EnvironmentScore;
  livingSpace: LivingSpaceScore;
  budget: BudgetScore;
  timeCommitment: TimeCommitmentScore;
  goodWithChildren: boolean;
  incompatibleSpecies: AnimalSpecies[];
};

export interface AnimalResponse {
  id: number;
  name: string;
  description: string;
  images: TCloudinaryImage[];
  species: AnimalSpecies;
  gender: AnimalGenders;
  dateOfBirth: Date;
  tags: AnimalTags[];
  vaccinated: boolean;
  sterilized: boolean;
  adoptionFee: number;
  adopted: boolean;
  organization: OrganizationResponse;
  location: TAnimalLocation;
  profile: TAnimalProfile;
}
