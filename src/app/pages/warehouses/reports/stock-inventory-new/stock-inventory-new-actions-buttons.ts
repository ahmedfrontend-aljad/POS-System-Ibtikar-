import { Component, inject } from '@angular/core';
import { ICellRendererAngularComp } from 'ag-grid-angular';
import { RouterModule } from '@angular/router';
import { CommonModule } from '@angular/common';
import { HelpersService } from '@services/helpers.service';

@Component({
  selector: 'app-stock-inventory-new-actions-button',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <a
      *ngIf="data"
      class="btn btn-icon btn-warning"
      (click)="viewItemMovement(data)"
      [routerLink]="['/items-movements', data.ItemUnitId]"
      target="_blank"
    >
      <i class="fa fa-solid fa-eye fs-4"></i>
    </a>
  `,
})
export class CustomerStockInventoryNewActionsButtonsComponent
  implements ICellRendererAngularComp
{
  data: any;
  filters: any;
  movementSources: any[] = [];
  helpers = inject(HelpersService);

  agInit(params: any): void {
    if (params.node?.rowPinned === 'bottom' || params.data?.isGroup) {
      this.data = null;
      return;
    }
    this.data = params.data;
    this.filters = params.filter;
    this.movementSources = params.context?.movementSources || [];
  }

  refresh(params: any): boolean {
    this.data = params.data;
    this.filters = params.filter;
    return true;
  }

  viewItemMovement(rowData: any) {
    this.helpers.setItemToLocalStorage('itemMovement', {
      filters: this.filters,
      item: rowData,
    });
  }
}
