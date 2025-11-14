import {
  apiUrl,
  generalLookupsApi,
  pricePolicyListApi,
  pricingPolicyApi,
  saleOrderApi,
  salesInvoicesApi,
} from '@constants/api.constant';
import { firstValueFrom } from 'rxjs';
import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { PAGE_SIZE } from '@constants/general.constant';
import { DataService } from '@services/data.service';

export const PostedSalesInvoiceResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return firstValueFrom(
    dataService.get(`${salesInvoicesApi}`, {
      params: {
        pageNumber: 1,
        pageSize: PAGE_SIZE,
      },
    })
  );
};

export const unPostedSalesInvoiceResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return firstValueFrom(
    dataService.get(
      `${apiUrl}/XtraAndPOS_SaleInvoiceReqNew/GetPagedSaleInvoiceReqByDate`,
      {
        params: {
          pageNumber: 1,
          pageSize: PAGE_SIZE,
        },
      }
    )
  );
};

export const unPostedInvResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  let params = {
    id: +route.params.unPostInvId,
  };
  return firstValueFrom(
    dataService.get(`${apiUrl}/XtraAndPOS_SaleInvoiceReqNew/GetSaleInvReq`, {
      params,
    })
  );
};

export const salesInvoiceDetailsByDocNoResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  let params = {
    docno: +route.params.docNo,
    Branchid: +route.params.branchId,
  };
  return firstValueFrom(
    dataService.get(
      `${apiUrl}/SaleInvoiceServiceNew/GetSaleInvoicesByIdOrDocNo`,
      {
        params,
      }
    )
  );
};

export const salesInvoiceDetailsByIdResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  let params = {
    id: +route.params.id,
  };
  return firstValueFrom(
    dataService.get(
      `${apiUrl}/SaleInvoiceServiceNew/GetSaleInvoicesByIdOrDocNo`,
      {
        params,
      }
    )
  );
};

export const salesReturnResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return firstValueFrom(
    dataService.post(
      `${apiUrl}/XtraAndPos_MobileLookups/GetPagedSaleInvoicesReturnNew`,
      {
        pageNumber: 1,
        pageSize: PAGE_SIZE,
      }
    )
  );
};

export const salesReturnDetailsByDocNoResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  let params = {
    docno: +route.params.docNo,
    Branchid: +route.params.branchId,
  };
  return firstValueFrom(
    dataService.get(
      `${apiUrl}/XtraAndPOS_SaleInvoiceReturnNew/GetSaleInvoiceReturnByIdOrDocNo`,
      { params }
    )
  );
};

export const salesReturnDetailsByIdResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  let params = {
    id: +route.params.id,
  };
  return firstValueFrom(
    dataService.get(
      `${apiUrl}/XtraAndPOS_SaleInvoiceReturnNew/GetSaleInvoiceReturnByIdOrDocNo`,
      { params }
    )
  );
};

export const pricingPolicyResolver: ResolveFn<boolean> = () => {
  const dataService = inject(DataService);
  return firstValueFrom(
    dataService.get(`${pricingPolicyApi}/PricingPolicyInfo`)
  );
};

export const pricingPolicyListsResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return firstValueFrom(
    dataService.get(`${pricePolicyListApi}/GetPagedPriceList`, {
      params: {
        pageNumber: 1,
        pageSize: PAGE_SIZE,
      },
    })
  );
};

export const pricingPolicyListResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  return firstValueFrom(
    dataService.get(`${pricePolicyListApi}/GetPagedPriceListDetail`, {
      params: {
        pageNumber: 1,
        pageSize: PAGE_SIZE,
        priceListId: route.params.id,
      },
    })
  );
};

export const offerPriceListsResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return firstValueFrom(
    dataService.post(
      `${apiUrl}/XtraAndPOS_SaleOfferPricesNew/GetPagedSaleOfferPriceList`,
      null,
      {
        params: {
          pageNumber: 1,
          pageSize: PAGE_SIZE,
        },
      }
    )
  );
};

export const offerPriceResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  return firstValueFrom(
    dataService.get(
      `${apiUrl}/XtraAndPOS_SaleOfferPricesNew/GetSaleOfferPriceById?id=${+route
        .params['id']}`
    )
  );
};

export const salesStatisticsResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return firstValueFrom(
    dataService.get(
      `${apiUrl}/SaleInvoiceServiceNew/GetallSalesReportGraphicData`
    )
  );
};

export const salesInvoiceInitResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return firstValueFrom(
    dataService.get(`${generalLookupsApi}/SalesInvoiceInit?Trx=1`)
  );
};

export const saleOrderListsResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return firstValueFrom(
    dataService.post(`${saleOrderApi}/GetPagedSaleOrderPriceListNew`, {
      pageNumber: 1,
      pageSize: PAGE_SIZE,
    })
  );
};

export const saleOrderResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  return firstValueFrom(
    dataService.get(
      `${saleOrderApi}/GetSaleOrderPriceById?id=${+route.params['id']}`
    )
  );
};
