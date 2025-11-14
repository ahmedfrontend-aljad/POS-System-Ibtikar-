import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { DataService } from '@services/data.service';
import { PAGE_SIZE } from '@constants/general.constant';
import { clientsApi, clientsGroupsApi } from '@constants/api.constant';

export const clientsListResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.post(`${clientsApi}/GetPagedClientData`, {
    pageNumber: 1,
    pageSize: PAGE_SIZE,
    searchValue: '',
  });
};

export const clientResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  return dataService.get(`${clientsApi}/GetClientById?id=${route.params.id}`);
};

export const clientsGroupsListResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.post(`${clientsGroupsApi}/GetPagedClientGroupData`, {
    pageNumber: 1,
    pageSize: PAGE_SIZE,
  });
};
