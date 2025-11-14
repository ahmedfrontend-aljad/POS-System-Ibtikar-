import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import {
  extractsApi,
  portsApi,
  shippingAgencyApi,
} from '@constants/api.constant';
import { PAGE_SIZE } from '@constants/general.constant';
import { DataService } from '@services/data.service';

export const portsResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.get(`${portsApi}/GetPagedPorts`, {
    params: { pageNumber: 1, pageSize: PAGE_SIZE },
  });
};

export const shippingAgencyResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.get(`${shippingAgencyApi}/GetPagedNavigationalAgency`, {
    params: { pageNumber: 1, pageSize: PAGE_SIZE },
  });
};

export const extractsResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.get(`${extractsApi}/GetPagedShipments`, {
    params: { pageNumber: 1, pageSize: PAGE_SIZE },
  });
};

export const extractResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  return dataService.get(`${extractsApi}/GetShipment?id=${route.params['id']}`);
};
