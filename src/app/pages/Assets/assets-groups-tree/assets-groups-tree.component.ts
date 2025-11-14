import { Component, inject, Input, OnInit } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { TreeModule } from 'primeng/tree';

@Component({
  selector: 'app-assets-groups-tree',
  standalone: true,
  imports: [TranslateModule, TreeModule],
  templateUrl: './assets-groups-tree.component.html',
})
export class AssetsGroupsTreeComponent {
  @Input() assetsGroupsTree: any;

  modal = inject(NgbActiveModal);

  nodeSelected(ev: any) {
    ev.node.expanded = !ev.node.expanded;
  }
}
