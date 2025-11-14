import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { apiUrl } from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { NgxSpinnerService } from 'ngx-spinner';
import { firstValueFrom, tap } from 'rxjs';

@Component({
  standalone: true,
  selector: 'app-account-settlement',
  templateUrl: './account-settlement.component.html',
  imports: [TranslateModule, EbtikarSelectComponent, SubmitButtonComponent],
})
export class AccountSettlementComponent implements OnInit {
  settlementAccountForm: FormGroup;
  accountApi = `${apiUrl}/XtraAndPOS_FinanceSettings/AccountsSearch`;

  fb = inject(FormBuilder);
  toast = inject(ToastService);
  modal = inject(NgbActiveModal);
  dataService = inject(DataService);
  spinner = inject(NgxSpinnerService);

  ngOnInit(): void {
    this.initForm();
  }

  initForm(): void {
    let OldAccCode;
    let NewAccCode;
    this.settlementAccountForm = this.fb.group({
      OldAccCode: [OldAccCode, [Validators.required]],
      NewAccCode: [NewAccCode, [Validators.required]],
    });
  }

  transfer(): void {
    this.spinner.show();
    let params = { ...this.settlementAccountForm.value };
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPos_AccountsNew/SettlementAccounts`, {
          params,
        })
        .pipe(
          tap((res) => {
            if (res.IsSuccess) {
              this.spinner.hide();
              this.modal.close(false);
              this.toast.show(Toast.transformed, { classname: Toast.success });
            }
          })
        )
    );
  }
}
