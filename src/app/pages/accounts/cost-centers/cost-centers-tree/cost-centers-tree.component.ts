import { Component, inject, Input } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { TreeModule } from 'primeng/tree';

@Component({
  selector: 'app-cost-centers-tree',
  standalone: true,
  imports: [TranslateModule, TreeModule],
  templateUrl: './cost-centers-tree.component.html',
})
export class CostCentersTreeComponent {
  @Input() accountsTree: any;

  modal = inject(NgbActiveModal);

  nodeSelected(ev: any) {
    ev.node.expanded = !ev.node.expanded;
  }
}
