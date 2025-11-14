import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import {
  clientsServicesCalls,
  clientsServicesMeeting,
  clientStatusApi,
  employeeTasksApi,
  newClientsApi,
} from '@constants/api.constant';
import { PAGE_SIZE } from '@constants/general.constant';
import { DataService } from '@services/data.service';

export const clientsStatusResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.post(`${clientStatusApi}/GetPagedClientStatuesData`, {
    pageNumber: 1,
    pageSize: PAGE_SIZE,
  });
};

export const employeeTasksResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.post(`${employeeTasksApi}/GetPagedEmployeeTaskData`, {
    pageNumber: 1,
    pageSize: PAGE_SIZE,
  });
};

export const newClientsResolver: ResolveFn<any> = () => {
  let dataService = inject(DataService);
  return dataService.post(`${newClientsApi}/GetPagedClientNewData`, {
    pageNumber: 1,
    pageSize: PAGE_SIZE,
  });
};

export const newClientResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  return dataService.get(
    `${newClientsApi}/GetClientNewById?id=${route.params.id}`
  );
};

export const clientsMeetingResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  return dataService.get(`${clientsServicesMeeting}/GetClientMeetings`, {
    pageNumber: 1,
    pageSize: PAGE_SIZE,
  });
};
export const clientMeetingResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  return dataService.get(`${clientsServicesMeeting}/GetClientMeetingById`);
};
export const clientCallsResolver: ResolveFn<any> = (route) => {
  let dataService = inject(DataService);
  return dataService.get(`${clientsServicesCalls}/GetClientCallings`);
};
