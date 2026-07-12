import { ProductionCompany } from '@prisma/client';

export interface IProductionCompanyRepository {
  search(query: string, limit?: number): Promise<ProductionCompany[]>;
  count(query: string): Promise<number>;
}

export const PRODUCTION_COMPANY_REPOSITORY = Symbol(
  'PRODUCTION_COMPANY_REPOSITORY',
);
