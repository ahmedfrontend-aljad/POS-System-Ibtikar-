import {
  FormArray,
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
import {
  clientsApi,
  generalLookupsApi,
  screenSettingsApi,
} from '@constants/api.constant';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { NgxSpinnerService } from 'ngx-spinner';

@Component({
  selector: 'app-add-screen-setting',
  templateUrl: './add-screen-setting.component.html',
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
export class AddScreenSettingComponent implements OnInit {
  screenSetting: any;
  screenSettingForm: FormGroup;
  branches: any[] = [];
  employees: any[] = [];
  selectedBranches: any[] = [];
  selectedEmployees: any[] = [];
  screenTypes = [
    { name: 'salesInvoice', value: 1 },
    { name: 'purchasesInvoice', value: 2 },
  ];
  accountsApi = `${generalLookupsApi}/GetAccountsByTrim`;
  accTreeAccountsData: any[];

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
        map((res) => res.screenSetting),
        tap((res) => {
          if (res?.IsSuccess) {
            this.screenSetting = res?.Obj;
            console.log(this.screenSetting);

            this.selectedBranches = this.screenSetting.entity?.Branches?.map(
              (obj: any) => {
                return {
                  id: obj.Id,
                  nameAr: obj.NameAr,
                  branchId: obj.BranchId,
                  branchName: obj.BranchName,
                  screenSettingId: obj.ScreenSettingId,
                };
              }
            );
            this.selectedEmployees = this.screenSetting.entity?.Employees?.map(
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
      this.dataService.get(`${screenSettingsApi}/ScreenSettingInit`).pipe(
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
    let buySymbole;
    let buyNumber;
    let saleSymbole;
    let saleNumber;
    let buyNotAffectStorage;
    let saleNotAffectStorage;
    let clientsAccountID;
    let salesAccountID;
    let salesAccountCode;
    let salesAccountName;
    let buyAccountID;
    let buyAccountCode;
    let buyAccountName;
    let salePriceIncluded = false;
    if (this.screenSetting) {
      this.accTreeAccountsData = [
        {
          Id:
            this.screenSetting.entity?.SalesAccountID ||
            this.screenSetting.entity?.BuyAccountID ||
            null,
          NameAr:
            this.screenSetting.entity?.SalesAccountName ||
            this.screenSetting.entity?.BuyAccountName,
        },
      ];
      clientsAccountID =
        this.screenSetting.entity?.SalesAccountID ||
        this.screenSetting.entity?.BuyAccountID ||
        null;
      salePriceIncluded = this.screenSetting.entity.SalePriceIncluded;
      salesAccountID = this.screenSetting.entity.SalesAccountID;
      salesAccountCode = this.screenSetting.entity.SalesAccountCode;
      salesAccountName = this.screenSetting.entity.SalesAccountName;
      buyAccountID = this.screenSetting.entity.BuyAccountID;
      buyAccountCode = this.screenSetting.entity.buyAccountCode;
      buyAccountName = this.screenSetting.entity.BuyAccountName;
      buyNotAffectStorage = this.screenSetting.entity.BuyNotAffectStorage;
      saleNotAffectStorage = this.screenSetting.entity.SaleNotAffectStorage;
      id = this.screenSetting.entity.Id;
      branchId = this.screenSetting.entity.BranchId;
      nameAr = this.screenSetting.entity.NameAr;
      chooseEntryScreen = this.screenSetting.entity.ChooseEntryScreen;
      buySymbole = this.screenSetting.entity.BuySymbole;
      buyNumber = this.screenSetting.entity.BuyNumber;
      saleSymbole = this.screenSetting.entity.SaleSymbole;
      saleNumber = this.screenSetting.entity.SaleNumber;
      employees = this.screenSetting.entity?.Employees?.map(
        (obj: any) => obj.EmployeeId
      );
      branches = this.screenSetting.entity?.Branches?.map(
        (obj: any) => obj.BranchId
      );
    }
    this.screenSettingForm = this.fb.group({
      id: [id],
      salePriceIncluded: [salePriceIncluded],
      clientsAccountID: [clientsAccountID],
      salesAccountID: [salesAccountID],
      salesAccountCode: [salesAccountCode],
      salesAccountName: [salesAccountName],
      buyAccountID: [buyAccountID],
      buyAccountCode: [buyAccountCode],
      buyAccountName: [buyAccountName],
      branchId: [branchId],
      nameAr: [nameAr, [Validators.required]],
      chooseEntryScreen: [chooseEntryScreen, [Validators.required]],
      employees: [employees, [Validators.required]],
      branches: [branches, [Validators.required]],
      buySymbole: [buySymbole],
      buyNumber: [buyNumber],
      saleSymbole: [saleSymbole],
      saleNumber: [saleNumber],
      buyNotAffectStorage: [buyNotAffectStorage],
      saleNotAffectStorage: [saleNotAffectStorage],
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
    if (ev?.value == 1) {
      this.screenSettingForm.patchValue({
        buySymbole: null,
        buyNumber: null,
        buyAccountID: null,
        buyAccountCode: null,
        buyAccountName: null,
      });
    } else {
      this.screenSettingForm.patchValue({
        saleSymbole: null,
        saleNumber: null,
        salesAccountID: null,
        salesAccountName: null,
        salesAccountCode: null,
      });
    }
  }

  submit(): void {
    let formValue = {
      ...this.screenSettingForm.value,
      employees: this.selectedEmployees,
      branches: this.selectedBranches,
    };
    this.helpers.cleanNullValues(formValue);
    this.loadingService.start();
    if (this.screenSetting) {
      firstValueFrom(
        this.dataService
          .put(`${screenSettingsApi}/UpdateScreenSetting`, formValue)
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.loadingService.stop();
                this.toast.show(Toast.updated, { classname: Toast.success });
                this.router.navigateByUrl('/screens-settings');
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
              this.router.navigateByUrl('/screens-settings');
            }
          })
        )
    );
  }

  selectAccount(ev: any): void {
    if (this.screenSettingForm.get('chooseEntryScreen')?.value == 1) {
      this.screenSettingForm.patchValue({
        salesAccountID: ev?.Id || null,
        salesAccountName: ev?.NameAr || null,
        salesAccountCode: ev?.AccCode || null,
        buyAccountID: null,
        buyAccountCode: null,
        buyAccountName: null,
      });
    }
    if (this.screenSettingForm.get('chooseEntryScreen')?.value == 2) {
      this.screenSettingForm.patchValue({
        buyAccountID: ev?.Id || null,
        buyAccountCode: ev?.NameAr || null,
        buyAccountName: ev?.AccCode || null,
        salesAccountID: null,
        salesAccountName: null,
        salesAccountCode: null,
      });
    }
  }
}
