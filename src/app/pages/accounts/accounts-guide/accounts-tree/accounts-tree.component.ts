import { Component, inject, Input } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { TreeModule } from 'primeng/tree';

@Component({
  selector: 'app-accounts-tree',
  standalone: true,
  imports: [TranslateModule, TreeModule],
  templateUrl: './accounts-tree.component.html',
})
export class AccountsTreeComponent {
  @Input() accountsTree: any;

  modal = inject(NgbActiveModal);

  nodeSelected(ev: any) {
    ev.node.expanded = !ev.node.expanded;
  }
}
