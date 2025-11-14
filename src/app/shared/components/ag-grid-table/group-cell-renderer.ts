import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { ICellRendererAngularComp } from 'ag-grid-angular';

@Component({
  selector: 'app-group-cell-renderer',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span *ngIf="params.data?.isGroup" (click)="toggleCollapse($event)">
      <i
        class="pi cursor-pointer fs-4 text-gray-700 "
        [ngClass]="params.data.collapsed ? 'pi-angle-right' : 'pi-angle-down'"
      >
      </i>
    </span>
  `,
})
export class GroupCellRendererSharedComponent
  implements ICellRendererAngularComp
{
  params: any;

  agInit(params: any): void {
    this.params = params;
  }

  refresh(): boolean {
    return false;
  }

  toggleCollapse(event: MouseEvent): void {
    event.stopPropagation();
    const group = this.params.data;
    if (group?.isGroup) {
      group.collapsed = !group.collapsed;
      this.params.toggleCollapse(group);
    }
  }
}
