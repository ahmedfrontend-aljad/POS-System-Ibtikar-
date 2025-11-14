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
  selector: 'app-add-cheque-setting',
  templateUrl: './add-cheque-setting.component.html',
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
export class AddChequeSettingComponent implements OnInit {
  chequeSetting: any;
  chequeSettingForm: FormGroup;
  branches: any[] = [];
  employees: any[] = [];
  defaultAccounts: any[];
  collectionAccounts: any[];
  intermediaryAccounts: any[];
  returnAccounts: any[];

  selectedBranches: any[] = [];
  selectedEmployees: any[] = [];
  screenTypes = [
    { name: 'receivedCheques', value: 5 },
    { name: 'exchangeCheques', value: 6 },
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
        map((res) => res.chequeSetting),
        tap((res) => {
          if (res?.IsSuccess) {
            this.chequeSetting = res?.Obj.entity;
            this.selectedBranches = this.chequeSetting.Branches.map(
              (obj: any) => {
                return {
                  id: obj.Id,
                  nameAr: obj.NameAr,
                  branchId: obj.BranchId,
                  branchName: obj.BranchName,
                  chequeSettingId: obj.chequeSettingId,
                };
              }
            );
            this.selectedEmployees = this.chequeSetting.Employees.map(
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
    let generateGl = true;
    let chequeInSymbole;
    let chequeInNumber;
    let chequeOutSymbole;
    let chequeOutNumber;
    let chequeDefaultAccountID;
    let chequeDefaultAccountCode;
    let chequeDefaultAccountName;
    let collectionAccountAccountID;
    let collectionAccountAccountCode;
    let collectionAccountAccountName;
    let intermediaryAccountID;
    let intermediaryAccountCode;
    let intermediaryAccountName;
    let chequesReturnAccountID;
    let chequesReturnAccountCode;
    let chequesReturnAccountName;

    if (this.chequeSetting) {
      id = this.chequeSetting.Id;
      branchId = this.chequeSetting.BranchId;
      nameAr = this.chequeSetting.NameAr;
      chooseEntryScreen = this.chequeSetting.ChooseEntryScreen;
      chequeInSymbole = this.chequeSetting.chequeInSymbole;
      chequeInNumber = this.chequeSetting.chequeInNumber;
      chequeOutSymbole = this.chequeSetting.chequeOutSymbole;
      chequeOutNumber = this.chequeSetting.chequeOutNumber;
      employees = this.chequeSetting.Employees.map(
        (obj: any) => obj.EmployeeId
      );
      branches = this.chequeSetting.Branches.map((obj: any) => obj.BranchId);
      generateGl = this.chequeSetting.GenerateGl;
      chequeDefaultAccountID =
        this.chequeSetting.ChequeDefaultAccountID || null;
      chequeDefaultAccountCode = this.chequeSetting.ChequeDefaultAccountCode;
      chequeDefaultAccountName = this.chequeSetting.ChequeDefaultAccountName;
      collectionAccountAccountID =
        this.chequeSetting.CollectionAccountAccountID || null;
      collectionAccountAccountCode =
        this.chequeSetting.CollectionAccountAccountCode;
      collectionAccountAccountName =
        this.chequeSetting.CollectionAccountAccountName;
      intermediaryAccountID = this.chequeSetting.IntermediaryAccountID;
      intermediaryAccountCode = this.chequeSetting.IntermediaryAccountCode;
      intermediaryAccountName = this.chequeSetting.IntermediaryAccountName;
      chequesReturnAccountID = this.chequeSetting.ChequesReturnAccountID;
      chequesReturnAccountCode = this.chequeSetting.ChequesReturnAccountCode;
      chequesReturnAccountName = this.chequeSetting.ChequesReturnAccountName;
      this.defaultAccounts = [
        {
          Id: this.chequeSetting?.ChequeDefaultAccountID || null,
          NameAr: this.chequeSetting?.ChequeDefaultAccountName,
        },
      ];
      this.collectionAccounts = [
        {
          Id: this.chequeSetting?.CollectionAccountAccountID || null,
          NameAr: this.chequeSetting?.CollectionAccountAccountName,
        },
      ];
      this.intermediaryAccounts = [
        {
          Id: this.chequeSetting?.IntermediaryAccountID || null,
          NameAr: this.chequeSetting?.IntermediaryAccountName,
        },
      ];
      this.returnAccounts = [
        {
          Id: this.chequeSetting?.ChequesReturnAccountID || null,
          NameAr: this.chequeSetting?.ChequesReturnAccountName,
        },
      ];
    }
    this.chequeSettingForm = this.fb.group({
      id: [id],
      branchId: [branchId],
      nameAr: [nameAr, [Validators.required]],
      chooseEntryScreen: [chooseEntryScreen, [Validators.required]],
      employees: [employees, [Validators.required]],
      branches: [branches, [Validators.required]],
      generateGl: [generateGl],
      chequeInSymbole: [chequeInSymbole],
      chequeInNumber: [chequeInNumber],
      chequeOutSymbole: [chequeOutSymbole],
      chequeOutNumber: [chequeOutNumber],
      chequeDefaultAccountID: [chequeDefaultAccountID, [Validators.required]],
      chequeDefaultAccountCode: [chequeDefaultAccountCode],
      chequeDefaultAccountName: [chequeDefaultAccountName],
      collectionAccountAccountID: [
        collectionAccountAccountID,
        [Validators.required],
      ],
      collectionAccountAccountCode: [collectionAccountAccountCode],
      collectionAccountAccountName: [collectionAccountAccountName],
      intermediaryAccountID: [intermediaryAccountID, [Validators.required]],
      intermediaryAccountCode: [intermediaryAccountCode],
      intermediaryAccountName: [intermediaryAccountName],
      chequesReturnAccountID: [chequesReturnAccountID, [Validators.required]],
      chequesReturnAccountCode: [chequesReturnAccountCode],
      chequesReturnAccountName: [chequesReturnAccountName],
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
    if (ev?.value == 5) {
      this.chequeSettingForm.patchValue({
        chequeOutSymbole: null,
        chequeOutNumber: null,
      });
    } else {
      this.chequeSettingForm.patchValue({
        chequeInSymbole: null,
        chequeInNumber: null,
      });
    }
  }
  selectDefaultAccount(ev: any): void {
    this.chequeSettingForm.patchValue({
      chequeDefaultAccountCode: ev?.AccCode || null,
      chequeDefaultAccountName: ev?.NameAr || null,
    });
  }

  selectCollectionAccount(ev: any): void {
    this.chequeSettingForm.patchValue({
      collectionAccountAccountCode: ev?.AccCode || null,
      collectionAccountAccountName: ev?.NameAr || null,
    });
  }

  selectIntermediaryAccount(ev: any): void {
    this.chequeSettingForm.patchValue({
      intermediaryAccountCode: ev?.AccCode || null,
      intermediaryAccountName: ev?.NameAr || null,
    });
  }

  selectReturnAccount(ev: any): void {
    this.chequeSettingForm.patchValue({
      chequesReturnAccountName: ev?.NameAr || null,
      chequesReturnAccountCode: ev?.AccCode || null,
    });
  }

  submit(): void {
    let formValue = {
      ...this.chequeSettingForm.value,
      employees: this.selectedEmployees,
      branches: this.selectedBranches,
    };
    this.helpers.cleanNullValues(formValue);
    this.loadingService.start();
    if (this.chequeSetting) {
      firstValueFrom(
        this.dataService
          .put(`${screenSettingsApi}/UpdateScreenSetting`, formValue)
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.loadingService.stop();
                this.toast.show(Toast.updated, { classname: Toast.success });
                this.router.navigateByUrl('/cheques-settings');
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
              this.router.navigateByUrl('/cheques-settings');
            }
          })
        )
    );
  }
}
