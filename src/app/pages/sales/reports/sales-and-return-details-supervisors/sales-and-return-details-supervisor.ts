import { Component } from '@angular/core';
import { ICellRendererAngularComp } from 'ag-grid-angular';
import { RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-customer-account-statement-actions-buttons',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <a
      *ngIf="data"
      class="btn btn-icon btn-warning"
      [routerLink]="[
        data['DocType'] === 1 ? '/sales-invoice' : '/sales-return',
        data.DocNo,
        data.BranchId
      ]"
      target="_blank"
    >
      <i class="fa fa-solid fa-eye fs-4"></i>
    </a>
  `,
})
export class salesAndReturnSupervisorActionsButtonsComponent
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
    return this.movementSources.find((doc) => doc.docType == docType)?.route;
  }

  getRouterLink(rowData: any): any[] {
    const baseRoute = this.getRoute(rowData?.DocType);
    if (rowData?.DocType === 7 || rowData?.DocType === 9) {
      return [baseRoute, rowData.DocNo, rowData.BranchId, rowData.DocType];
    }
    return [baseRoute, rowData.DocNo, rowData.BranchId];
  }
}
