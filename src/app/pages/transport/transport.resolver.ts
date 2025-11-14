import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import {
  receiveOrderTransportApi,
  spendOrderTransportApi,
} from '@constants/api.constant';
import { PAGE_SIZE } from '@constants/general.constant';
import { DataService } from '@services/data.service';
import { firstValueFrom } from 'rxjs';

export const receiveOrderListTransportResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.post(
    `${receiveOrderTransportApi}/GetReceiveStorageTransportPaged`,

    {
      pageNumber: 1,
      pageSize: PAGE_SIZE,
    }
  );
};

export const receiveOrderTransportResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  let params = {
    docno: +route.params.docNo,
    Branchid: +route.params.branchId,
  };
  return firstValueFrom(
    dataService.get(`${receiveOrderTransportApi}/GetReceiveStorageTransport`, {
      params,
    })
  );
};

export const spendOrderListTransportResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.post(
    `${spendOrderTransportApi}/GetSpendStorageTransportPaged`,

    {
      pageNumber: 1,
      pageSize: PAGE_SIZE,
    }
  );
};

export const spendOrderTransportResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  let params = {
    docno: +route.params.docNo,
    Branchid: +route.params.branchId,
  };
  return firstValueFrom(
    dataService.get(`${spendOrderTransportApi}/GetSpendStorageTransport`, {
      params,
    })
  );
};
