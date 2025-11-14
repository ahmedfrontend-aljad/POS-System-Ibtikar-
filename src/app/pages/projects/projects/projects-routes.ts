import { NgModule } from '@angular/core';
import { RouterModule, Route } from '@angular/router';
import { ProjectsListComponent } from './projects-list/projects-list.component';
import { AddProjectComponent } from './add-project/add-project.component';
import { projectResolver, projectsListResolver } from '../projects.resolver';

export const projectsRoutes: Route[] = [
  {
    path: '',
    component: ProjectsListComponent,
    resolve: {
      projects: projectsListResolver,
    },
  },

  {
    path: 'add',
    component: AddProjectComponent,
  },
  {
    path: ':id',
    component: AddProjectComponent,
    resolve: {
      project: projectResolver,
    },
  },
];
