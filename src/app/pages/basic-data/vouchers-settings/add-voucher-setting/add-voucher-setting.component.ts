import {
  FormGroup,
  Validators,
  FormBuilder,
  ReactiveFormsModule,
} from '@angular/forms';
import { Toast } from '@enums/toast.enum';
import { CommonModule } from '@angular/common';
import { firstValueFrom, map, tap } from 'rxjs';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { DataService } from '@services/data.service';
import { TranslateModule } from '@ngx-translate/core';
import { ToastService } from '@services/toast-service';
import { Component, inject, OnInit } from '@angular/core';
import { NgbNavModule } from '@ng-bootstrap/ng-bootstrap';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { generalLookupsApi, screenSettingsApi } from '@constants/api.constant';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { NgxSpinnerService } from 'ngx-spinner';

@Component({
  selector: 'app-add-voucher-setting',
  templateUrl: './add-voucher-setting.component.html',
  standalone: true,
  imports: [
    RouterModule,
    NgbNavModule,
    CommonModule,
    TranslateModule,
    InlineSVGModule,
    ReactiveFormsModule,
    SubmitButtonComponent,
    EbtikarInputComponent,
    EbtikarSelectComponent,
  ],
})
export class AddVoucherSettingComponent implements OnInit {
  voucherSetting: any;
  voucherSettingForm: FormGroup;
  branches: any[] = [];
  employees: any[] = [];
  selectedBranches: any[] = [];
  selectedEmployees: any[] = [];
  screenTypes = [
    { name: 'receiptVouchers', value: 3 },
    { name: 'paymentVouchers', value: 4 },
  ];
  accountsApi = `${generalLookupsApi}/GetAccountsByTrim`;

  router = inject(Router);
  fb = inject(FormBuilder);
  toast = inject(ToastService);
  route = inject(ActivatedRoute);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  loadingService = inject(LoadingService);
  spinner = inject(NgxSpinnerService);

  ngOnInit(): void {
    this.getPageInit();
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.voucherSetting),
        tap((res) => {
          if (res?.IsSuccess) {
            this.voucherSetting = res?.Obj.entity;
            this.selectedBranches = this.voucherSetting.Branches.map(
              (obj: any) => {
                return {
                  id: obj.Id,
                  nameAr: obj.NameAr,
                  branchId: obj.BranchId,
                  branchName: obj.BranchName,
                  voucherSettingId: obj.voucherSettingId,
                };
              }
            );
            this.selectedEmployees = this.voucherSetting.Employees.map(
              (obj: any) => {
                return {
                  id: obj.Id,
                  nameAr: obj.NameAr,
                  employeeId: obj.EmployeeId,
                  employeeName: obj.EmployeeName,
                };
              }
            );
          }
        })
      )
    );
    this.initForm();
  }

  getPageInit(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService.get(`${screenSettingsApi}/screenSettingInit`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.spinner.hide();
            this.branches = res.Obj.BranchList;
            this.employees = res.Obj.EmployeeList;
            this.branches.forEach((el: any) => {
              el['selectAllGroup'] = 'selectAllGroup';
              el['selected'] = false;
            });
            this.employees.forEach((el: any) => {
              el['selectAllGroup'] = 'selectAllGroup';
              el['selected'] = false;
            });
          }
        })
      )
    );
  }

  initForm(): void {
    let id;
    let branchId;
    let nameAr;
    let chooseEntryScreen;
    let employees;
    let branches;
    let generateGl;
    let receiptSymbole;
    let receiptNumber;
    let paymentSymbole;
    let paymentNumber;
    if (this.voucherSetting) {
      id = this.voucherSetting.Id;
      branchId = this.voucherSetting.BranchId;
      nameAr = this.voucherSetting.NameAr;
      chooseEntryScreen = this.voucherSetting.ChooseEntryScreen;
      receiptSymbole = this.voucherSetting.ReceiptSymbole;
      receiptNumber = this.voucherSetting.ReceiptNumber;
      paymentSymbole = this.voucherSetting.paymentSymbole;
      paymentNumber = this.voucherSetting.paymentNumber;
      employees = this.voucherSetting.Employees.map(
        (obj: any) => obj.EmployeeId
      );
      branches = this.voucherSetting.Branches.map((obj: any) => obj.BranchId);
      generateGl = this.voucherSetting.GenerateGl;
    }
    this.voucherSettingForm = this.fb.group({
      id: [id],
      branchId: [branchId],
      nameAr: [nameAr, [Validators.required]],
      chooseEntryScreen: [chooseEntryScreen, [Validators.required]],
      employees: [employees, [Validators.required]],
      branches: [branches, [Validators.required]],
      generateGl: [generateGl],
      receiptSymbole: [receiptSymbole],
      receiptNumber: [receiptNumber],
      paymentSymbole: [paymentSymbole],
      paymentNumber: [paymentNumber],
    });
  }

  addBranches(ev: any): void {
    this.selectedBranches.push({
      branchId: ev?.Id,
      nameAr: ev?.NameAr,
      branchName: ev?.NameAr || ev?.NameEn,
    });
  }

  removedBranches(ev: any): void {
    let index = this.selectedBranches.findIndex((el) => el.branchId === ev?.Id);
    this.selectedBranches.splice(index, 1);
  }

  addEmployees(ev: any): void {
    this.selectedEmployees.push({
      employeeId: ev?.Id,
      nameAr: ev?.NameAr,
      employeeName: ev?.NameAr,
    });
  }

  removedEmployees(ev: any): void {
    let index = this.selectedEmployees.findIndex(
      (el) => el.employeeId === ev?.Id
    );
    this.selectedEmployees.splice(index, 1);
  }

  changeScreenType(ev: any): void {
    if (ev?.value == 3) {
      this.voucherSettingForm.patchValue({
        paymentSymbole: null,
        paymentNumber: null,
      });
    } else {
      this.voucherSettingForm.patchValue({
        receiptSymbole: null,
        receiptNumber: null,
      });
    }
  }

  submit(): void {
    let formValue = {
      ...this.voucherSettingForm.value,
      employees: this.selectedEmployees,
      branches: this.selectedBranches,
    };
    this.helpers.cleanNullValues(formValue);
    this.loadingService.start();
    if (this.voucherSetting) {
      firstValueFrom(
        this.dataService
          .put(`${screenSettingsApi}/UpdateScreenSetting`, formValue)
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.loadingService.stop();
                this.toast.show(Toast.updated, { classname: Toast.success });
                this.router.navigateByUrl('/vouchers-settings');
              }
            })
          )
      );
      return;
    }
    firstValueFrom(
      this.dataService
        .post(`${screenSettingsApi}/CreateScreenSetting`, formValue)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.toast.show(Toast.added, { classname: Toast.success });
              this.router.navigateByUrl('/vouchers-settings');
            }
          })
        )
    );
  }
}
