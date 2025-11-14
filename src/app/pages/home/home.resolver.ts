import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { apiUrl } from '@constants/api.constant';
import { DataService } from '@services/data.service';

export const homeResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.get(`${apiUrl}/Dashboard/HomeInfo`);
};
