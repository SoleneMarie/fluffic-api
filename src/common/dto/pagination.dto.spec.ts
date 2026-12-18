import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { PaginationDto } from './pagination.dto';

describe('PaginationDto', () => {
  it('should use default values when no parameters are provided', async () => {
    const dto = plainToInstance(PaginationDto, {});

    expect(dto.page).toBe(1);
    expect(dto.limit).toBe(12);

    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });

  it('should transform string parameters into numbers', async () => {
    const dto = plainToInstance(PaginationDto, {
      page: '2',
      limit: '24',
    });

    expect(dto.page).toBe(2);
    expect(dto.limit).toBe(24);

    const errors = await validate(dto);
    expect(errors).toHaveLength(0);
  });

  it('should reject a page lower than 1', async () => {
    const dto = plainToInstance(PaginationDto, { page: '0' });

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'page')).toBe(true);
  });

  it('should reject a limit greater than 100', async () => {
    const dto = plainToInstance(PaginationDto, { limit: '101' });

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'limit')).toBe(true);
  });

  it('should reject non-integer values', async () => {
    const dto = plainToInstance(PaginationDto, {
      page: '1.5',
    });

    const errors = await validate(dto);

    expect(errors.some((error) => error.property === 'page')).toBe(true);
  });
});
