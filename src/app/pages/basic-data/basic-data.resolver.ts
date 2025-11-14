import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { shiftsApi } from '@constants/api.constant';
import { PAGE_SIZE } from '@constants/general.constant';
import { DataService } from '@services/data.service';

export const shiftsResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.post(`${shiftsApi}/GetAllShiftPaged`, null, {
    params: {
      pageNumber: 1,
      pageSize: PAGE_SIZE,
      statues: true,
    },
  });
};

export const shiftsReportResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.post(`${shiftsApi}/GetAllShiftPaged`, null, {
    params: {
      pageNumber: 1,
      pageSize: PAGE_SIZE,
    },
  });
};
