import {
  FormGroup,
  Validators,
  FormBuilder,
  ReactiveFormsModule,
} from '@angular/forms';
import { Toast } from '@enums/toast.enum';
import { firstValueFrom, tap } from 'rxjs';
import { DataService } from '@services/data.service';
import { TranslateModule } from '@ngx-translate/core';
import { ToastService } from '@services/toast-service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { Component, inject, Input, OnInit } from '@angular/core';
import { banksApi, generalLookupsApi } from '@constants/api.constant';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';

@Component({
  standalone: true,
  imports: [
    TranslateModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    SubmitButtonComponent,
    EbtikarSelectComponent,
  ],
  selector: 'app-add-bank',
  templateUrl: './add-bank.component.html',
})
export class AddBankComponent implements OnInit {
  @Input() bank: any;
  bankForm: FormGroup;
  accTreeAccountsData: any[];
  accountsApi = `${generalLookupsApi}/GetAccountsByTrim`;

  fb = inject(FormBuilder);
  toast = inject(ToastService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  activeDrawer = inject(NgbActiveOffcanvas);
  loadingService = inject(LoadingService);

  ngOnInit(): void {
    this.initForm();
    this.bankInit();
    if (this.bank?.BankAccountID) {
      this.accTreeAccountsData = [
        {
          Id: this.bank?.BankAccountID,
          NameAr: this.bank?.BankAccountName,
        },
      ];
    }
  }

  bankInit(): void {
    firstValueFrom(
      this.dataService.get(`${banksApi}/BankInit`).pipe(
        tap((res) => {
          if (res?.IsSuccess && !this.bank) {
            this.bankForm.patchValue({
              code: `${res.Obj.docNo}`,
            });
          }
        })
      )
    );
  }

  initForm(): void {
    let id;
    let code;
    let notes;
    let nameAr;
    let nameEn;
    let branchId;
    let bankAccount;
    let bankAccountID;
    let bankAccountCode;
    let bankAccountName;
    if (this.bank) {
      id = this.bank.Id;
      code = this.bank.Code;
      notes = this.bank.Notes;
      nameAr = this.bank.NameAr;
      nameEn = this.bank.NameEn;
      branchId = this.bank.BranchId;
      bankAccount = this.bank?.BankAccount;
      bankAccountCode = this.bank?.BankAccountCode;
      bankAccountName = this.bank?.BankAccountName;
      bankAccountID = this.bank?.BankAccountID || null;
    }
    this.bankForm = this.fb.group({
      id: [id],
      code: [code],
      notes: [notes],
      nameEn: [nameEn],
      branchId: [branchId],
      bankAccount: [bankAccount],
      bankAccountID: [bankAccountID],
      bankAccountCode: [bankAccountCode],
      bankAccountName: [bankAccountName],
      nameAr: [nameAr, [Validators.required]],
    });
  }

  selectAccount(ev: any): void {
    this.bankForm.patchValue({
      bankAccount: ev?.Guid || null,
      bankAccountName: ev?.NameAr || null,
      bankAccountCode: ev?.AccCode || null,
    });
  }

  submit(): void {
    this.loadingService.start();
    this.helpers.cleanNullValues(this.bankForm.value);
    if (this.bank) {
      firstValueFrom(
        this.dataService
          .put(`${banksApi}/UpdateBank`, this.bankForm.value)
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.loadingService.stop();
                this.activeDrawer.close(true);
                this.toast.show(Toast.updated, {
                  classname: Toast.success,
                });
              }
            })
          )
      );
      return;
    }
    firstValueFrom(
      this.dataService.post(`${banksApi}/CreateBank`, this.bankForm.value).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.loadingService.stop();
            this.activeDrawer.close(true);
            this.toast.show(Toast.added, {
              classname: Toast.success,
            });
          }
        })
      )
    );
  }
}
