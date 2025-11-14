import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import {
  proceduresTypesApi,
  apiUrl,
  citiesApi,
  countriesApi,
  docTypesApi,
  exchangesApi,
  holidaysTypesApi,
  hospitalsApi,
  loansApi,
  nationalitiesApi,
  notificationsTypesApi,
  specialtiesApi,
  workCardApi,
} from '@constants/api.constant';
import { PAGE_SIZE } from '@constants/general.constant';
import { DataService } from '@services/data.service';

export const citiesResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.get(`${citiesApi}/GetCityService`);
};

export const countriesResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.get(`${countriesApi}/GetCountryService`);
};

export const nationalitiesResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.get(`${nationalitiesApi}/GetNationalityService`);
};

export const hospitalsResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.get(`${hospitalsApi}/GetHospitalService`);
};

export const exchangesResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.get(`${exchangesApi}/GetAllowanceService`);
};

export const specialtiesResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.get(`${specialtiesApi}/GetSpecializationsService`);
};

export const documentTypesResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.get(`${docTypesApi}/GetDocTypesService`);
};

export const loansResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.get(`${loansApi}/GetLoanService`);
};

export const loanResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  return dataService.get(
    `${loansApi}/GetLoanServiceById?id=${route.params.id}`
  );
};

export const workCardListResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.get(`${workCardApi}/GetWorkCardService`);
};

export const holidaysTypesListResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.get(`${holidaysTypesApi}/GetEmpVacationTypesService`);
};
export const holidaysTypesResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  return dataService.get(
    `${holidaysTypesApi}/GetEmpVacationTypesByIdService?id=${route.params.id}`
  );
};

export const employeeCardListResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.post(
    `${apiUrl}/ExtraAndPOS_Employee/EmployeeManagementInfoPaged`,
    {
      pageNumber: 1,
      pageSize: PAGE_SIZE,
    }
  );
};

export const employeeCardResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  return dataService.get(
    `${apiUrl}/ExtraAndPOS_Employee/GetEmployeeById?id=${route.params.id}`
  );
};
export const workCardResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  return dataService.get(
    `${apiUrl}/XtraAndPOS_WorkCard/GetWorkCardByIdService?id=${route.params.id}`
  );
};

export const proceduresTypesListResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.post(
    `${proceduresTypesApi}/GetProcedureTypesServicePaged`,
    {
      pageNumber: 1,
      pageSize: PAGE_SIZE,
    }
  );
};

export const notificationsTypesListResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.post(
    `${notificationsTypesApi}/GeteNotificationTypesServicePaged`,
    {
      pageNumber: 1,
      pageSize: PAGE_SIZE,
    }
  );
};
