import { inject } from "@angular/core";
import { ResolveFn } from "@angular/router";
import { sectionsApi, tablesApi } from "@constants/api.constant";
import { DataService } from "@services/data.service";

export const sectionsResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.get(`${sectionsApi}/GetSectionsService`);
};
export const tablesResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.get(`${tablesApi}/GetTablesService`);
};
