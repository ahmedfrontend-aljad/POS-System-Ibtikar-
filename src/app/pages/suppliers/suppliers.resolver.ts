import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { suppliersApi } from '@constants/api.constant';
import { PAGE_SIZE } from '@constants/general.constant';
import { DataService } from '@services/data.service';

export const suppliersListResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.post(`${suppliersApi}/GetPagedSupplierData`, {
    pageNumber: 1,
    pageSize: PAGE_SIZE,
  });
};

export const supplierResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  return dataService.get(
    `${suppliersApi}/GetSupplierById?id=${route.params.id}`
  );
};

export const suppliersGroupsListResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.post(`${suppliersApi}/GetPagedSupplierGroupData`, {
    pageNumber: 1,
    pageSize: PAGE_SIZE,
  });
};
