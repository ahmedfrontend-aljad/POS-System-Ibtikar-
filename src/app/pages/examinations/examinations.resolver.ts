import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { apiUrl } from '@constants/api.constant';
import { DataService } from '@services/data.service';

export const examinationsResolver: ResolveFn<boolean> = (route, state) => {
  let dataService = inject(DataService);
  return dataService.get(
    `${apiUrl}/IXtraAndPOS_Examination/GetAllExaminationNew`
  );
};
