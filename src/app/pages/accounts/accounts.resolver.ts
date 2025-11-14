import {
  apiUrl,
  bankAccountsApi,
  costCentersApi,
  exchangeChequesApi,
  initGlApi,
  notifyDebitApi,
  receivedChequesApi,
  treasuriesApi,
  treasuryManagementApi,
} from '@constants/api.constant';
import { firstValueFrom } from 'rxjs';
import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { PAGE_SIZE } from '@constants/general.constant';
import { DataService } from '@services/data.service';

export const receiptVouchersListResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return firstValueFrom(
    dataService.get(
      `${treasuryManagementApi}/GetPagedTreasuryTransactionList`,
      {
        params: { pageNumber: 1, pageSize: PAGE_SIZE },
      }
    )
  );
};

export const receiptVoucherResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  let params = {
    docno: +route.params.docNo,
    Branchid: +route.params.branchId,
  };
  return firstValueFrom(
    dataService.get(`${treasuryManagementApi}/GetTreasuryIn`, { params })
  );
};

export const paymentVoucherListResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return firstValueFrom(
    dataService.get(
      `${treasuryManagementApi}/GetPagedTreasuryTransactionOutList`,
      {
        params: { pageNumber: 1, pageSize: PAGE_SIZE },
      }
    )
  );
};

export const paymentVoucherResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  let params = {
    docno: +route.params.docNo,
    Branchid: +route.params.branchId,
  };
  return firstValueFrom(
    dataService.get(`${treasuryManagementApi}/GetTreasuryOut`, { params })
  );
};

export const manualRestrictionsListResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return firstValueFrom(
    dataService.get(`${treasuryManagementApi}/GetPagedGeneralLedgerList`, {
      params: { pageNumber: 1, pageSize: PAGE_SIZE },
    })
  );
};

export const manualRestrictionResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  let params = {
    docno: +route.params.docNo,
    Branchid: +route.params.branchId,
    docType: route.params.docType,
  };
  return firstValueFrom(
    dataService.get(`${treasuryManagementApi}/GetTreasurySettlement`, {
      params,
    })
  );
};

export const accountsGuideListResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return firstValueFrom(
    dataService.get(`${apiUrl}/XtraAndPos_AccountsNew/GetPagedAccTree2`, {
      params: { pageNumber: 1, pageSize: PAGE_SIZE },
    })
  );
};

export const accountsGuideResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  return firstValueFrom(
    dataService.get(
      `${apiUrl}/ExtraAndPOS_AccTree/GetAccByAutoCode?Code=${route.params.code}`
    )
  );
};

export const initGlListResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return firstValueFrom(
    dataService.get(`${initGlApi}/GetPagedGeneralLedgerList`, {
      params: { pageNumber: 1, pageSize: PAGE_SIZE },
    })
  );
};

export const initGlResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  let params = {
    docno: +route.params.docNo,
    Branchid: +route.params.branchId,
    docType: route.params.docType,
  };
  return firstValueFrom(
    dataService.get(`${initGlApi}/GetInitGlById`, { params })
  );
};

export const receivedChequesResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return firstValueFrom(
    dataService.post(`${receivedChequesApi}/GetPagedChequeInList`, {
      pageNumber: 1,
      pageSize: PAGE_SIZE,
    })
  );
};

export const receivedChequeResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  let params = {
    docno: +route.params.docNo,
    Branchid: +route.params.branchId,
  };
  return firstValueFrom(
    dataService.get(`${receivedChequesApi}/GetChequeIn`, { params })
  );
};

export const exchangeChequesResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return firstValueFrom(
    dataService.get(`${exchangeChequesApi}/GetPagedChequeOutList`, {
      params: { pageNumber: 1, pageSize: PAGE_SIZE },
    })
  );
};

export const exchangeChequeResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  let params = {
    docno: +route.params.docNo,
    Branchid: +route.params.branchId,
  };
  return firstValueFrom(
    dataService.get(`${exchangeChequesApi}/GetChequeOut`, { params })
  );
};

export const costCentersResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.post(`${costCentersApi}/GetCostCenterPagedList`, null, {
    params: {
      pageNumber: 1,
      pageSize: PAGE_SIZE,
    },
  });
};

export const treasuriesResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.post(`${treasuriesApi}/GetPagedTreasuryList`, null, {
    params: {
      pageNumber: 1,
      pageSize: PAGE_SIZE,
    },
  });
};

export const notifyDebitListResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return firstValueFrom(
    dataService.get(`${notifyDebitApi}/GetPagedTrxNotifyDebitList`, {
      params: { pageNumber: 1, pageSize: PAGE_SIZE },
    })
  );
};

export const notifyDebitResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  let params = {
    docno: +route.params.docNo,
    Branchid: +route.params.branchId,
  };
  return firstValueFrom(
    dataService.get(`${notifyDebitApi}/GetTrxNotifyDebit`, { params })
  );
};
