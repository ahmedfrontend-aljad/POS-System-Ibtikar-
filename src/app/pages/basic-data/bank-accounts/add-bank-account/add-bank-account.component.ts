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
import { bankAccountsApi, generalLookupsApi } from '@constants/api.constant';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { NgxSpinnerService } from 'ngx-spinner';

@Component({
  selector: 'app-add-bank-account',
  standalone: true,
  imports: [
    TranslateModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    SubmitButtonComponent,
    EbtikarSelectComponent,
  ],
  templateUrl: './add-bank-account.component.html',
})
export class AddBankAccountComponent implements OnInit {
  @Input() bankAccount: any;
  bankForm: FormGroup;
  pageInit: any;

  fb = inject(FormBuilder);
  toast = inject(ToastService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  activeDrawer = inject(NgbActiveOffcanvas);
  loadingService = inject(LoadingService);
  spinner = inject(NgxSpinnerService);

  ngOnInit(): void {
    this.initForm();
    this.bankInit();
  }

  bankInit(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService.get(`${bankAccountsApi}/BankAccountInit`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.spinner.hide();
            this.pageInit = res.Obj;
            if (!this.bankAccount) {
              this.bankForm.patchValue({
                code: `${res.Obj.No}`,
              });
            }
          }
        })
      )
    );
  }

  initForm(): void {
    let id;
    let nameAr;
    let nameEn;
    let notes;
    let branchId;
    let code;
    let bankId;
    let bankName;
    let accountNo;
    if (this.bankAccount) {
      id = this.bankAccount.Id;
      code = this.bankAccount.Code;
      notes = this.bankAccount.Notes;
      nameAr = this.bankAccount.NameAr;
      nameEn = this.bankAccount.NameEn;
      branchId = this.bankAccount.BranchId;
      bankId = this.bankAccount?.BankId;
      bankName = this.bankAccount?.BankName;
      accountNo = this.bankAccount?.AccountNo;
    }
    this.bankForm = this.fb.group({
      id: [id],
      code: [code],
      notes: [notes],
      nameEn: [nameEn],
      branchId: [branchId],
      bankId: [bankId],
      bankName: [bankName],
      accountNo: [accountNo],
      nameAr: [nameAr, [Validators.required]],
    });
  }

  selectBank(ev: any): void {
    this.bankForm.patchValue({
      bankName: ev?.nam || null,
    });
  }

  submit(): void {
    this.loadingService.start();
    this.helpers.cleanNullValues(this.bankForm.value);
    if (this.bankAccount) {
      firstValueFrom(
        this.dataService
          .put(`${bankAccountsApi}/Update`, this.bankForm.value)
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
      this.dataService
        .post(`${bankAccountsApi}/Create`, this.bankForm.value)
        .pipe(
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
