import { Component, inject, Input, OnInit } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { TreeModule } from 'primeng/tree';

@Component({
  selector: 'app-items-groups-tree',
  standalone: true,
  imports: [TranslateModule, TreeModule],
  templateUrl: './items-groups-tree.component.html',
})
export class ItemsGroupsTreeComponent {
  @Input() itemsGroupsTree: any;

  modal = inject(NgbActiveModal);

  nodeSelected(ev: any) {
    ev.node.expanded = !ev.node.expanded;
  }
}
