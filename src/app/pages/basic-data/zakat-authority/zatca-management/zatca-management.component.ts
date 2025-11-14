import { Router } from '@angular/router';
import { firstValueFrom, tap } from 'rxjs';
import { CommonModule } from '@angular/common';
import { NgxSpinnerService } from 'ngx-spinner';
import { apiUrl } from '@constants/api.constant';
import { Component, inject } from '@angular/core';
import { DataService } from '@services/data.service';
import { ReactiveFormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { ZATCA_Token } from '@constants/general.constant';
import { NgbNavModule } from '@ng-bootstrap/ng-bootstrap';
import { HelpersService } from '@services/helpers.service';
import { SentInvoicesComponent } from '../sent-invoices/sent-invoices.component';
import { UnsentInvoicesComponent } from '../unsent-invoices/unsent-invoices.component';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { SentReturnInvoicesComponent } from '../sent-return-invoices/sent-return-invoices.component';
import { UnsentReturnInvoicesComponent } from '../unsent-return-invoices/unsent-return-invoices.component';

@Component({
  standalone: true,
  imports: [
    CommonModule,
    NgbNavModule,
    TranslateModule,
    ReactiveFormsModule,
    SentInvoicesComponent,
    EbtikarInputComponent,
    UnsentInvoicesComponent,
    SentReturnInvoicesComponent,
    UnsentReturnInvoicesComponent,
  ],
  selector: 'app-zatca-management',
  templateUrl: './zatca-management.component.html',
})
export class ZatcaManagementComponent {
  router = inject(Router);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  spinner = inject(NgxSpinnerService);

  zatcaSignOut(): void {
    firstValueFrom(
      this.dataService.get(`${apiUrl}/Portal/Logout`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.router.navigateByUrl('/zakat-authority-login');
            this.helpers.removeItemFromLocalStorage(ZATCA_Token);
          }
        })
      )
    );
  }
}
