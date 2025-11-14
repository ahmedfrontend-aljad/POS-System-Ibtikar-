import { firstValueFrom, tap } from 'rxjs';
import { CommonModule } from '@angular/common';
import { apiUrl } from '@constants/api.constant';
import { DataService } from '@services/data.service';
import { Router, RouterModule } from '@angular/router';
import { ToastService } from '@services/toast-service';
import { NgbNavModule } from '@ng-bootstrap/ng-bootstrap';
import { Component, OnInit, inject } from '@angular/core';
import { HelpersService } from '@services/helpers.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { PostedSalesInvoicesComponent } from '../posted-sales-invoices/posted-sales-invoices.component';
import { UnpostedSalesInvoiceComponent } from '../unposted-sales-invoice/unposted-sales-invoice.component';
import { USER_PROFILE } from '@constants/general.constant';
@Component({
  imports: [
    CommonModule,
    RouterModule,
    NgbNavModule,
    TranslateModule,
    PostedSalesInvoicesComponent,
    UnpostedSalesInvoiceComponent,
  ],
  standalone: true,
  selector: 'app-sales-invoice',
  templateUrl: './sales-invoice-list.component.html',
})
export class SalesInvoiceListComponent implements OnInit {
  isUserShiftOpened: boolean;
  isPosPage: boolean;
  userProfile = USER_PROFILE;
  active = 1;

  router = inject(Router);
  toast = inject(ToastService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  translate = inject(TranslateService);

  async ngOnInit() {
    this.isPosPage = this.router.url.includes('pos');
    this.active = this.isPosPage ? 2 : 1;
    this.checkIfUserShiftOpened();
  }

  checkIfUserShiftOpened(): void {
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/ExtraAndPOS_Shift/IsUserShiftOpened`)
        .pipe(
          tap((res) => {
            if (res?.Obj?.IsUserShiftOpened) {
              this.isUserShiftOpened = res.Obj.IsUserShiftOpened;
            }
          })
        )
    );
  }
}
