import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { CarModelApi, carsApi, CarTypesApi, rentCarsApi } from '@constants/api.constant';
import { PAGE_SIZE } from '@constants/general.constant';
import { DataService } from '@services/data.service';

export const carsResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.post(`${carsApi}/GetPagedCarData`, {
    pageNumber: 1,
    pageSize: PAGE_SIZE,
  });
};

export const rentCarsResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.post(`${rentCarsApi}/GetPagedRentCar`, {
    pageNumber: 1,
    pageSize: PAGE_SIZE,
  });
};

export const rentCarResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  return dataService.get(`${rentCarsApi}/GetRentCarById?id=${route.params.id}`);
};


export const cartypeListResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.post(`${CarTypesApi}/GetPagedCarTypeData`, {
    pageNumber: 1,
    pageSize: PAGE_SIZE,
  });
};

export const carmodelListResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.post(`${CarModelApi}/GetPagedCarModelData`, {
    pageNumber: 1,
    pageSize: PAGE_SIZE,
  });
};