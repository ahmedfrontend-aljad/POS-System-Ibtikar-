import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import {
  apiUrl,
  itemCollectionsApi,
  itemsOpeningBalancesApi,
  receiveOrderApi,
  spendStorageApi,
  stockAdjustmentApi,
  storesApi,
  treasuryManagementApi,
} from '@constants/api.constant';
import { PAGE_SIZE } from '@constants/general.constant';
import { DataService } from '@services/data.service';
import { firstValueFrom } from 'rxjs';

export const inventoryTransfersResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return firstValueFrom(
    dataService.get(`${treasuryManagementApi}/GetPagedTransfers`, {
      params: {
        pageNumber: 1,
        pageSize: PAGE_SIZE,
      },
    })
  );
};

export const approvedTransferResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);

  return firstValueFrom(
    dataService.get(
      `${treasuryManagementApi}/GetTransferByDocAndBranch?id=${+route.params
        .id}`
    )
  );
};

export const transferUnderProcedureResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  return firstValueFrom(
    dataService.get(`${treasuryManagementApi}/GetTransferById`, {
      params: {
        id: route.params.id,
        type: 'pending',
      },
    })
  );
};

export const itemGroupsListResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return firstValueFrom(
    dataService.get(`${apiUrl}/XtraAndPos_ItemsGroupNew/GetPagedItemGrpups`, {
      params: {
        pageNumber: 1,
        pageSize: PAGE_SIZE,
      },
    })
  );
};

export const itemsListResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return firstValueFrom(
    dataService.get(`${apiUrl}/XtraAndPos_ItemsNew/GetPagedItems`, {
      params: {
        pageNumber: 1,
        pageSize: PAGE_SIZE,
      },
    })
  );
};
export const itemResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  return firstValueFrom(
    dataService.get(
      `${apiUrl}/XtraAndPos_ItemsNew/GetItemById?id=${route.params.id}`
    )
  );
};

export const storesResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.post(`${storesApi}/GetPagedStorageList`, null, {
    params: {
      pageNumber: 1,
      pageSize: PAGE_SIZE,
    },
  });
};

export const itemsOpeningBalancesResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.post(
    `${itemsOpeningBalancesApi}/GetOpenBalancePaged`,
    null,
    {
      params: {
        pageNumber: 1,
        pageSize: PAGE_SIZE,
      },
    }
  );
};

export const itemOpeningBalanceResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  let params = {
    docno: +route.params.docNo,
    Branchid: +route.params.branchId,
  };
  return firstValueFrom(
    dataService.get(`${itemsOpeningBalancesApi}/GetOpenBalanceByDocNo`, {
      params,
    })
  );
};

export const spendStorageListResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.post(`${spendStorageApi}/GetSpendStoragePaged`, {
    pageNumber: 1,
    pageSize: PAGE_SIZE,
  });
};

export const spendStorageResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  let params = {
    docno: +route.params.docNo,
    Branchid: +route.params.branchId,
  };
  return firstValueFrom(
    dataService.get(`${spendStorageApi}/GetSpendStorage`, { params })
  );
};

export const receiveOrderListResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.post(`${receiveOrderApi}/GetReceiveStoragePaged`, null, {
    params: {
      pageNumber: 1,
      pageSize: PAGE_SIZE,
    },
  });
};

export const receiveOrderResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  let params = {
    docno: +route.params.docNo,
    Branchid: +route.params.branchId,
  };
  return firstValueFrom(
    dataService.get(`${receiveOrderApi}/GetReceiveStorage`, { params })
  );
};

export const stockAdjustmentListResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.post(`${stockAdjustmentApi}/GetPagedStorageAdjustment`, {
    pageNumber: 1,
    pageSize: PAGE_SIZE,
  });
};

export const stockAdjustmentResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  return firstValueFrom(
    dataService.get(
      `${stockAdjustmentApi}/GetStorageAdjustmentById?id=${route.params.id}`
    )
  );
};

export const itemCollectionListResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.get(`${itemCollectionsApi}/GetCollectingItemsPaged`, {
    params: {
      pageNumber: 1,
      pageSize: PAGE_SIZE,
    },
  });
};

export const itemCollectionResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  let params = {
    docno: +route.params.docNo,
    Branchid: +route.params.branchId,
  };
  return firstValueFrom(
    dataService.get(`${itemCollectionsApi}/GetCollectingItems`, { params })
  );
};


export const unitsResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  return firstValueFrom(
    dataService.get(`${apiUrl}/XtraAndPos_ItemsGroupNew/GetUnites`)
  );
};
