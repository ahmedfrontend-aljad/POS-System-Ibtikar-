import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { apiUrl, manufactoringApi } from '@constants/api.constant';
import { DataService } from '@services/data.service';
import { firstValueFrom } from 'rxjs';
export const manufactoringListResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.get(`${manufactoringApi}/GetModelManufactoringService`);
};
export const productManufactoringListResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.get(`${apiUrl}/XtraAndPos_ProductManufacturing/GetProductManufactoringService`);
};
export const productManufactoringResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
   let params = {
      id: +route.params.id,
    };
    return firstValueFrom(
      dataService.get(
        `${apiUrl}/XtraAndPos_ProductManufacturing/GetProductManufactoringById`,
        {
          params,
        }
      )
    );
};
export const ModelManufactoringResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
   let params = {
      id: +route.params.id,
    };
    return firstValueFrom(
      dataService.get(
        `${apiUrl}/XtraAndPos_ProductManufacturing/GetModelManufactoringByIdService`,
        {
          params,
        }
      )
    );
};
