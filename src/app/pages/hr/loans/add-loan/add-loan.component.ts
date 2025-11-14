import { Toast } from '@enums/toast.enum';
import { firstValueFrom, map, tap } from 'rxjs';
import { CommonModule } from '@angular/common';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { DataService } from '@services/data.service';
import { TranslateModule } from '@ngx-translate/core';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { ToastService } from '@services/toast-service';
import { Component, inject, OnInit } from '@angular/core';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { apiUrl, branchesApi, loansApi } from '@constants/api.constant';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';

@Component({
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    TranslateModule,
    InlineSVGModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    SubmitButtonComponent,
    EbtikarSelectComponent,
  ],
  selector: 'app-add-loan',
  templateUrl: './add-loan.component.html',
})
export class AddLoanComponent implements OnInit {
  loan: any;
  branches: any = [];
  currencies: any = [];
  loanForm: FormGroup;
  isManager: boolean = false;
  employeeName: string | null = null;
  EmployeeByTermApi = `${apiUrl}/XtraAndPOS_EmployeeContract/SearchtEmployeeByTrim`;

  router = inject(Router);
  fb = inject(FormBuilder);
  toast = inject(ToastService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  loadingService = inject(LoadingService);
  route = inject(ActivatedRoute);
  employee: any;

  ngOnInit(): void {
    const userProfile = this.helpers.getItemFromLocalStorage('USER_PROFILE');
    this.isManager = userProfile?.CanShowLoans;

    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.loan),
        tap((res) => {
          if (res?.IsSuccess) {
            this.loan = res?.Obj;
            this.employee = res?.Obj?.emp;
            if (this.employee && !this.isManager) {
              this.employeeName = this.employee.NameAr || userProfile?.FullName || userProfile?.UserName;
            }
          }
        })
      )
    );
    this.initForm();
    this.getBranches();
    this.getCurrencies();
    this.setupInstallmentCalculations();
    this.setupEmployeeDebtsListener();
  }

  getBranches(): void {
    firstValueFrom(
      this.dataService.get(`${branchesApi}/GetAllForDropDown`).pipe(
        tap((res) => {
          this.branches = res;
        })
      )
    );
  }

  getCurrencies(): void {
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPOS_HREmployee/GetCurrencyForDropDown`)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.currencies = res.Obj.Currencies;
              if (!this.loan) {
                let defaultCurrency = this.currencies.find(
                  (el: any) => el.IsDefault
                );
                this.loanForm.patchValue({ currencyId: defaultCurrency?.Id });
              }
            }
          })
        )
    );
  }

  initForm(): void {
    let branchId;
    let currencyId;
    let employeeId;
    let debtId = 1;
    let jobId;
    let debts = 0;
    let endInstallment;
    let installmentCount = 0;
    let installmentValue = 0;
    let lastInstallmentValue = 0;
    let notes;
    let startInstallment = new Date();
    let totaloan = 0;

    const userProfile = this.helpers.getItemFromLocalStorage('USER_PROFILE');
    if (!this.loan) {
      branchId = +userProfile?.BranchId || null;
      employeeId = this.isManager ? null : userProfile?.EmployeeId;
      this.employeeName = this.isManager ? null : userProfile?.FullName || userProfile?.UserName;
    }
    if (this.loan) {
      branchId = this.loan?.LoansInfo?.BranchId ?? null;
      currencyId = this.loan?.LoansInfo?.CurrencyId ?? null;
      debtId = this.loan?.LoansInfo?.DebtId ?? null;
      debts = this.loan?.LoansInfo?.Debts ?? null;
      employeeId = this.isManager ? this.loan?.LoansInfo?.EmployeeId : userProfile?.EmployeeId;
      this.employeeName = this.isManager ? this.employee?.NameAr : userProfile?.FullName || userProfile?.UserName;
      endInstallment = new Date(this.loan?.LoansInfo?.EndInstallment) ?? null;
      installmentCount = this.loan?.LoansInfo?.InstallmentCount ?? 0;
      installmentValue = this.loan?.LoansInfo?.InstallmentValue ?? 0;
      lastInstallmentValue = this.loan?.LoansInfo?.LastInstallmentValue ?? 0;
      notes = this.loan?.LoansInfo?.Notes ?? '';
      startInstallment = new Date(this.loan?.LoansInfo?.StartInstallment) ?? 0;
      totaloan = this.loan?.LoansInfo?.Totaloan ?? 0;
    }

    this.loanForm = this.fb.group({
      branchId: [branchId],
      currencyId: [currencyId],
      debtId: [debtId],
      debts: [{ value: debts, disabled: true }],
      employeeId: [{ value: employeeId, disabled: !this.isManager }],
      endInstallment: [endInstallment],
      installmentCount: [installmentCount],
      installmentValue: [{ value: installmentValue, disabled: true }],
      jobId: [0],
      lastInstallmentValue: [{ value: lastInstallmentValue, disabled: true }],
      notes: [notes],
      startInstallment: [startInstallment],
      totaloan: [totaloan],
    });

    if (employeeId) {
      this.getEmployeeDebts(employeeId);
    }
  }

  setupInstallmentCalculations(): void {
    this.loanForm.get('totaloan')?.valueChanges.subscribe(() => this.calculateInstallments());
    this.loanForm.get('installmentCount')?.valueChanges.subscribe(() => this.calculateInstallments());
    this.loanForm.get('startInstallment')?.valueChanges.subscribe(() => this.calculateInstallments());
    this.loanForm.get('endInstallment')?.valueChanges.subscribe(() => this.calculateInstallments());
  }

  setupEmployeeDebtsListener(): void {
    this.loanForm.get('employeeId')?.valueChanges.subscribe((employeeId) => {
      if (employeeId) {
        this.getEmployeeDebts(employeeId);
        if (this.isManager) {
          this.getEmployeeName(employeeId);
        }
      } else {
        this.loanForm.patchValue({ debts: 0 });
        this.employeeName = null;
      }
    });
  }

  getEmployeeDebts(employeeId: string): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService.get(`${apiUrl}/XtraAndPOS_Loans/GetEmployeeDebts?employeeId=${employeeId}`).pipe(
        tap((res) => {
          this.loadingService.stop();
          if (res?.IsSuccess) {
            this.loanForm.patchValue({ debts: res.Obj.TotalDebts || 0 });
          } else {
            this.toast.show('تعذر جلب المديونيات', { classname: Toast.error });
            this.loanForm.patchValue({ debts: 0 });
          }
        })
      )
    );
  }

  getEmployeeName(employeeId: string): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService.get(`${apiUrl}/XtraAndPOS_EmployeeContract/GetEmployeeById?id=${employeeId}`).pipe(
        tap((res) => {
          this.loadingService.stop();
          if (res?.IsSuccess) {
            this.employeeName = res.Obj.NameAr || res.Obj.FullName || employeeId;
          } else {
            this.employeeName = employeeId;
            this.toast.show('تعذر جلب اسم الموظف', { classname: Toast.error });
          }
        })
      )
    );
  }

  calculateInstallments(): void {
    const totalLoan = this.loanForm.get('totaloan')?.value || 0;
    const installmentCount = this.loanForm.get('installmentCount')?.value || 0;



    const installmentValue = Math.floor(totalLoan / installmentCount);
    const lastInstallmentValue = totalLoan - installmentValue * (installmentCount - 1);

    this.loanForm.patchValue({
      installmentValue: installmentValue,
      lastInstallmentValue: lastInstallmentValue,
    });
  }

  submit(): void {

    const totalLoan = this.loanForm.get('totaloan')?.value || 0;
    const installmentCount = this.loanForm.get('installmentCount')?.value || 0;
    const startDate = new Date(this.loanForm.get('startInstallment')?.value);
    const endDate = new Date(this.loanForm.get('endInstallment')?.value);

    if (endDate <= startDate) {
      this.toast.show('تاريخ نهاية القسط يجب أن يكون بعد تاريخ البداية', { classname: Toast.error });
      this.loanForm.get('endInstallment')?.setErrors({ invalidDate: true });
      return;
    }

    if (totalLoan <= 0) {
      this.toast.show('مبلغ القرض يجب أن يكون أكبر من صفر', { classname: Toast.error });
      this.loanForm.get('totaloan')?.setErrors({ invalidAmount: true });
      return;
    }

    if (installmentCount <= 0) {
      this.toast.show('عدد الأقساط يجب أن يكون أكبر من صفر', { classname: Toast.error });
      this.loanForm.get('installmentCount')?.setErrors({ invalidCount: true });
      return;
    }

    let formValue = {
      ...this.loanForm.getRawValue(),
      employeeId: !this.isManager ? this.helpers.getItemFromLocalStorage('USER_PROFILE')?.EmployeeId : this.loanForm.get('employeeId')?.value,
      startInstallment: this.helpers.formatDate(this.loanForm.get('startInstallment')?.value),
      endInstallment: this.helpers.formatDate(this.loanForm.get('endInstallment')?.value),
    };
    Object.keys(formValue).forEach((key: any) => {
      if (formValue[key] == null) {
        delete formValue[key];
      }
    });

    this.loadingService.start();
    if (this.loan) {
      firstValueFrom(
        this.dataService
          .put(`${loansApi}/UpdateLoanService?id=${this.loan.LoansInfo.Id}`, formValue)
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.loadingService.stop();
                this.router.navigateByUrl('/loans');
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
      this.dataService.post(`${loansApi}/CreateLoanService`, formValue).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.loadingService.stop();
            this.router.navigateByUrl('/loans');
            this.toast.show(Toast.added, {
              classname: Toast.success,
            });
          }
        })
      )
    );
  }
}