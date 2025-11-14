import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { apiUrl, branchSettingsApi } from '@constants/api.constant';
import { PAGE_SIZE } from '@constants/general.constant';
import { DataService } from '@services/data.service';

export const financialSettingsResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.get(
    `${apiUrl}/XtraAndPOS_FinanceSettings/FinanceSettingInit`
  );
};

export const branchesSettingsResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.post(`${branchSettingsApi}/BranchSettingGetPaged`, null, {
    params: {
      pageNumber: 1,
      pageSize: PAGE_SIZE,
    },
  });
};

export const branchSettingResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  return dataService.get(
    `${branchSettingsApi}/GetBranchById?id=${+route.params['id']}`
  );
};
