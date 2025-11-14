import { Component, inject, Input, OnInit } from '@angular/core';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';

@Component({
  selector: 'app-sale-invoice-summary',
  templateUrl: './sale-invoice-summary.component.html',
  standalone: true,
  imports: [TranslateModule],
})
export class SaleInvoiceSummaryComponent {
  @Input() invoiceSummary: any;

  modal = inject(NgbActiveModal);
}
