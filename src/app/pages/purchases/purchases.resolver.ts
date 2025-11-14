import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import {
  apiUrl,
  buyInvoiceReturnApi,
  purchaseOrderApi,
} from '@constants/api.constant';
import { PAGE_SIZE } from '@constants/general.constant';
import { DataService } from '@services/data.service';

export const purchasesInvoiceListResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.get(
    `${apiUrl}/XtraAndPos_BuyInvoiceNewService/GetPagedBuyInvoicesList`,
    {
      params: {
        type: 1,
        pageNumber: 1,
        pageSize: PAGE_SIZE,
      },
    }
  );
};

export const purchasesInvoiceResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  let params = {
    docno: +route.params.docNo,
    Branchid: +route.params.branchId,
  };
  return dataService.post(
    `${apiUrl}/XtraAndPos_BuyInvoiceNewService/GetBuyInvoicesByIdOrDocNo`,
    null,
    { params }
  );
};

export const purchasesReturnListResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.get(
    `${apiUrl}/XtraAndPos_BuyInvoiceNewService/GetPagedBuyInvoicesList`,
    {
      params: {
        type: 2,
        pageNumber: 1,
        pageSize: PAGE_SIZE,
      },
    }
  );
};

export const purchasesReturnResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  let params = {
    docno: +route.params.docNo,
    Branchid: +route.params.branchId,
  };

  return dataService.get(
    `${apiUrl}/XtraAndPos_BuyInvoiceReturnNew/GetBuyInvoiceReturn`,
    { params }
  );
};

export const purchaseOrderListResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.post(`${purchaseOrderApi}/GetPagedOfferPriceList`, null, {
    params: {
      pageNumber: 1,
      pageSize: PAGE_SIZE,
    },
  });
};

export const purchaseOrderResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  return dataService.get(
    `${purchaseOrderApi}/GetBuyOfferPriceById?id=${+route.params['id']}`
  );
};
