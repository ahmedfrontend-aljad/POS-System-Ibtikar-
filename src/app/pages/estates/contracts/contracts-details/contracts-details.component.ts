import { CommonModule, DatePipe } from '@angular/common';
import { Component, EventEmitter, inject, Input, Output } from '@angular/core';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';

@Component({
  selector: 'app-contracts-details',
  standalone: true,
  imports: [DatePipe, CommonModule, TranslateModule],
  templateUrl: './contracts-details.component.html',
})
export class ContractsDetailsComponent {
  private readonly _NgbActiveOffcanvas = inject(NgbActiveOffcanvas);

  @Input() contract: any;
  @Output() close = new EventEmitter();

  closeOffevance() {
    this._NgbActiveOffcanvas.close(true);
  }
}
