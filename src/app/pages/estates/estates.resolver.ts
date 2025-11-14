import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import {
  apiUrl,
  bedsApi,
  buildingsApi,
  contracts,
  floorsApi,
  realEstatReports,
  roomsApi,
  treasuryManagementApi,
} from '@constants/api.constant';
import { PAGE_SIZE } from '@constants/general.constant';
import { DataService } from '@services/data.service';
import { firstValueFrom } from 'rxjs';

export const buildingsListResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.get(`${buildingsApi}/GetAllBuilding`);
};
export const dashboardestates: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.get(`${contracts}/GetExpiringContractsAndPayments`);
};

export const floorsListResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.get(`${floorsApi}/GetAllFloor`);
};

export const roomsListResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.get(`${roomsApi}/GetAllRoom`, {
    params: {
      pageNumber: 1,
      pageSize: PAGE_SIZE,
    },
  });
};

export const contractsResolver: ResolveFn<any> = () => {
  const dataService = inject(DataService);
  const token = localStorage.getItem('E_K_T');

  const body = {
    pageNumber: 1,
    pageSize: 10,
    searchValue: '',
    clientId: null,
  };
  const headers = {
    Authorization: `Bearer ${token}`,
  };

  return dataService.post(`${contracts}/GetPagedContractData`, body, {
    headers,
  });
};

export const rentUnitsListResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  return dataService.get(`${apiUrl}/XtraAndPOS_RentUnit/GetPagedRentUnites`, {
    params: {
      pageNumber: 1,
      pageSize: PAGE_SIZE,
    },
  });
};

export const rentUnitResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  return dataService.get(
    `${apiUrl}/XtraAndPOS_RentUnit/GetRentUniteById?id=${+route.params['id']}`
  );
};

export const rentUnitByDocNoResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  let params = {
    DocNo: +route.params.docNo,
    Branchid: +route.params.branchId,
  };
  return dataService.get(
    `${apiUrl}/XtraAndPOS_RentUnit/GetRentUniteByIdOrDocNo`,
    { params }
  );
};

export const receiptVouchersListResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return firstValueFrom(
    dataService.get(
      `${treasuryManagementApi}/GetPagedTreasuryForRealStateTransactionList`,
      {
        params: { pageNumber: 1, pageSize: PAGE_SIZE },
      }
    )
  );
};

export const RentedUnrentedContractsListResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.post(`${realEstatReports}/RentedUnrentedReport`, {});
};
export const bedsListResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.post(`${bedsApi}/GetPagedRoomComponent`, {
    pageNumber: 1,
    pageSize: PAGE_SIZE,
  });
};
