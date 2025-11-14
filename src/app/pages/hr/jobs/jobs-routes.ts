import { Route } from '@angular/router';
import { employeeCardListResolver, employeeCardResolver } from '../hr.resolver';
import { JobCategoriesListComponent } from './job-category/job-category-list/job-category-list.component';
import { AddJobCategoryComponent } from './job-category/add-job-category/add-job-category.component';
import { AddJobsComponent } from './jobs/add-jobs/add-jobs.component';
import { JobsListComponent } from './jobs/jobs-list/jobs-list.component';

export const jobsRoutes: Route[] = [
  {
    path: 'category-list',
    component: JobCategoriesListComponent,

  },
  {
    path: 'add-category',
    component: AddJobCategoryComponent,
  },
  {
    path: 'add-jobs',
    component: AddJobsComponent,
  },
  {
    path: 'jobs-list',
    component: JobsListComponent,
  }
];
