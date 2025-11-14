import { Component, inject, Input, OnInit } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { TreeModule } from 'primeng/tree';

@Component({
  standalone: true,
  imports: [TranslateModule, TreeModule],
  selector: 'app-items-tree',
  templateUrl: './items-tree.component.html',
})
export class ItemsTreeComponent {
  @Input() itemsTree: any;

  modal = inject(NgbActiveModal);

  nodeSelected(ev: any) {
    ev.node.expanded = !ev.node.expanded;
  }
}
