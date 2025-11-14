import { Component } from '@angular/core';
import { ICellRendererAngularComp } from 'ag-grid-angular';
import { RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-movements-actions-buttons',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <a
      *ngIf="data"
      class="btn btn-icon btn-warning"
      [ngClass]="{
        'disabled-link': !getRoute(data?.DocType),
        'btn-light-warning': !getRoute(data?.DocType)
      }"
      [routerLink]="getRouterLink(data)"
      target="_blank"
    >
      <i class="fa fa-solid fa-eye fs-4"></i>
    </a>
  `,
})
export class MovementsActionsButtonsComponent
  implements ICellRendererAngularComp
{
  data: any;
  movementSources: any[] = [];

  agInit(params: any): void {
    if (params.node?.rowPinned === 'bottom' || params.data?.isGroup) {
      this.data = null;
      return;
    }
    this.data = params.data;
    this.movementSources = params.context?.movementSources || [];
  }

  refresh(): boolean {
    return false;
  }

  getRoute(docType: number): any {
    return this.movementSources.find((doc) => doc.value == docType)?.route;
  }

  getRouterLink(rowData: any): any[] {
    const baseRoute = this.getRoute(rowData?.DocType);
    if (rowData?.DocType === 7 || rowData?.DocType === 9) {
      return [baseRoute, rowData.DocNo, rowData.BranchId, rowData.DocType];
    }
    if (rowData?.DocType === 5) {
      return [baseRoute, 'view-transfer', rowData.DocId];
    }
    return [baseRoute, rowData.DocNo, rowData.BranchId];
  }
}
