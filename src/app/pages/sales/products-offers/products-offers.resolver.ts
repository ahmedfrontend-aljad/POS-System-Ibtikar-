import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { productsOffersApi } from '@constants/api.constant';
import { PAGE_SIZE } from '@constants/general.constant';
import { DataService } from '@services/data.service';

export const productsOffersListResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.post(`${productsOffersApi}/GetItemOffersPaged`, null, {
    params: {
      pageNumber: 1,
      pageSize: PAGE_SIZE,
    },
  });
};

export const productOfferResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  return dataService.get(
    `${productsOffersApi}/GetItemOfferById?id=${route.params.id}`
  );
};
