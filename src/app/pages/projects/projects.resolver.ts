import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { apiUrl } from '@constants/api.constant';
import { PAGE_SIZE } from '@constants/general.constant';
import { DataService } from '@services/data.service';

export const projectsListResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.get(
    `${apiUrl}/XtraAndPos_ProjectsService/GetPagedProjectList`,
    {
      params: {
        pageNumber: 1,
        pageSize: PAGE_SIZE,
      },
    }
  );
};

export const projectResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  return dataService.get(
    `${apiUrl}/XtraAndPos_ProjectsService/GetProject?id=${route.params.id}`
  );
};

export const extractsListResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.get(
    `${apiUrl}/XtraAndPos_ExtractService/GetPagedExtractList`,
    {
      params: {
        pageNumber: 1,
        pageSize: PAGE_SIZE,
      },
    }
  );
};

export const extractResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  return dataService.get(
    `${apiUrl}/XtraAndPos_ExtractService/GetExtract?id=${route.params.id}`
  );
};
