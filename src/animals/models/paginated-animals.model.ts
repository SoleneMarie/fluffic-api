import { AnimalListItemResponse } from './animal-list-item-response.model';

export interface PaginatedAnimals {
  animals: AnimalListItemResponse[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}
