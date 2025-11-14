import {
  FormGroup,
  Validators,
  FormBuilder,
  FormControl,
  ReactiveFormsModule,
} from '@angular/forms';
import { Toast } from '@enums/toast.enum';
import { CommonModule } from '@angular/common';
import { firstValueFrom, map, tap } from 'rxjs';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { DataService } from '@services/data.service';
import { TranslateModule } from '@ngx-translate/core';
import { ToastService } from '@services/toast-service';
import { NgbNavModule } from '@ng-bootstrap/ng-bootstrap';
import { Component, inject, OnInit } from '@angular/core';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { apiUrl, pricingPolicyApi } from '@constants/api.constant';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { FileUploadComponent } from '@components/file-upload/file-upload.component';
import { NgxSpinnerService } from 'ngx-spinner';

@Component({
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    NgbNavModule,
    InlineSVGModule,
    TranslateModule,
    ReactiveFormsModule,
    SubmitButtonComponent,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    FileUploadComponent,
  ],
  selector: 'app-add-employee-card',
  templateUrl: './add-employee-card.component.html',
})
export class AddEmployeeCardComponent implements OnInit {
  employee: any;
  managementInfo: any;
  branches: any[] = [];
  employeeForm: FormGroup;
  userBranches: any[];
  bankAccounts: any[] = [];
  pricePolicyList: any[] = [];
  changePassword = new FormControl(false);
  genderList = [
    {
      name: 'male',
      value: 1,
    },
    {
      name: 'female',
      value: 2,
    },
  ];
  identityTypeList = [
    {
      value: 1,
      name: 'civilRegistry',
    },
    {
      value: 2,
      name: 'iqama',
    },
  ];
  maritalStatusList = [
    {
      name: 'married',
      value: 1,
    },
    {
      name: 'single',
      value: 2,
    },
  ];
  qualificationsList = [
    {
      value: 1,
      name: 'uneducated',
    },
    {
      value: 2,
      name: 'primary',
    },
    {
      value: 3,
      name: 'secondary',
    },
    {
      value: 4,
      name: 'institute',
    },
    {
      value: 5,
      name: 'bachelor',
    },
    {
      value: 6,
      name: 'دكتوراه',
      nameE: 'pHD',
    },
  ];
  statusList = [
    {
      name: 'active',
      value: 1,
    },
    {
      name: 'notActive',
      value: 2,
    },
  ];
  dealWithCustomersList = [
    {
      name: 'allCompanyClients',
      value: 1,
    },
    {
      name: 'branchCustomers',
      value: 2,
    },
    {
      name: 'specificClients',
      value: 3,
    },
  ];
  paymentMethods = [
    { name: 'cash', value: 1 },
    { name: 'debt', value: 2 },
  ];

  supervisorsApi = `${apiUrl}/XtraAndPos_GeneralLookups/GetSupervisor`;

  router = inject(Router);
  fb = inject(FormBuilder);
  toast = inject(ToastService);
  route = inject(ActivatedRoute);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  loadingService = inject(LoadingService);
  spinner = inject(NgxSpinnerService);

  ngOnInit(): void {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.employeeCard),
        tap((res) => {
          if (res?.IsSuccess) {
            this.employee = res?.Obj;
          }
        })
      )
    );
    this.initForm();
    this.getInfo();
    this.getPricePolicyList();
  }

  getInfo(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/ExtraAndPOS_Employee/ManagementInfo`)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.spinner.hide();
              this.managementInfo = res.Obj;
              this.branches = this.managementInfo.branchs;
              if (!this.employee) {
                this.employeeForm.patchValue({
                  nationalityId: this.managementInfo?.nationality[0]?.Id || 0,
                  treasuryId: this.managementInfo?.treasury[0]?.Id || null,
                  storageId: this.managementInfo?.storage[0]?.Id || null,
                  specializationId:
                    this.managementInfo?.Specialization[0]?.Id || 0,
                  jobNameId: this.managementInfo?.JobName[0]?.Id || 0,
                  bankAccountId: this.managementInfo?.bankAccount[0]?.Id || 0,
                  currencyId:
                    this.managementInfo?.Currencyies.find(
                      (curr: any) => curr?.IsDefault == true
                    ).Id ||
                    this.managementInfo?.Currencyies[0]?.Id ||
                    0,
                });
              }
              this.branches.forEach((el: any) => {
                el['selectAllGroup'] = 'selectAllGroup';
                el['selected'] = false;
              });
            }
          })
        )
    );
  }

  getPricePolicyList(): void {
    firstValueFrom(
      this.dataService.get(`${pricingPolicyApi}/PricingPolicyInfo`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.pricePolicyList = res.Obj.Obj.PricingManagement;
          }
        })
      )
    );
  }

  SelectedRole(ev: any): void {
    this.employeeForm.patchValue({
      roleName: ev?.NameAr || null,
    });
  }

  SelectedRoleGroup(ev: any): void {
    this.employeeForm.patchValue({
      roleGroupName: ev?.NameAr || null,
    });
  }

  initForm(): void {
    let id;
    let sno;
    let iban;
    let phone;
    let title;
    let email;
    let nameAr;
    let gender;
    let mobile;
    let roleId;
    let nameEn;
    let userId;
    let barcode;
    let address;
    let statusId;
    let lastName;
    let branchId;
    let filePath;
    let fileType;
    let password;
    let userName;
    let roleName;
    let branches;
    let storageId;
    let jobId = 0;
    let jobNameId;
    let startDate;
    let treasuryId;
    let secondName;
    let currencyId;
    let newPassword;
    let basicSalary;
    let paymentType;
    let isUserLogin;
    let identityType;
    let fileSize = 0;
    let passwordHash;
    let active = true;
    let nationalityId;
    let maritalStatus;
    let companyId = 1;
    let annualVacDays;
    let bankAccountId;
    let employeeId = 1;
    let divisionId = 0;
    let sectoionId = 0;
    let identityNumber;
    let contractPeriod;
    let fileDescription;
    let contractEndDate;
    let specializationId;
    let isCashier = false;
    let date = new Date();
    let contractStartDate;
    let possibilityOfGiveBonus;
    let birthDate = new Date();
    let dealingWithCustomersId = 1;
    let highestAcademicQualification;
    let identityEndDate = new Date();
    let isSalesRepresentative = false;
    let identityCreationDate = new Date();
    let possibilityOfAddingDiscount = false;
    let canShowLoans = false;
    let possibilityOfChangingThePrice = false;
    let possibilityOfChangingPaymentType = false;
    let possibilityOfSaleByMinus = false;
    let pricePolicyId;
    let pricePolicyName;
    let roleGroupId;
    let roleGroupName;
    let possibilityOfTransferByMinus;
    let showEmpAsSalesMan;
    let isSuperVisor;
    let superVisorId;
    let superVisorName;
    // not in api
    let firstName;
    let employeeNo;
    if (this.employee) {
      isSuperVisor = this.employee?.Employee?.IsSuperVisor;
      superVisorId = this.employee?.Employee?.SuperVisorId;
      superVisorName = this.employee?.Employee?.SuperVisorName;
      showEmpAsSalesMan = this.employee?.Employee?.ShowEmpAsSalesMan;
      possibilityOfTransferByMinus =
        this.employee?.Employee?.PossibilityOfTransferByMinus;
      userId = this.employee?.User?.Id;
      roleGroupName = this.employee?.User?.RoleGroupName;
      sno = this.employee?.Employee?.SNO;
      iban = this.employee?.Employee?.IBAN;
      title = this.employee?.Employee?.Title;
      jobId = this.employee?.Employee?.JobId;
      phone = this.employee?.Employee?.Phone;
      email = this.employee?.Employee?.Email;
      nameAr = this.employee?.Employee?.NameAr;
      nameEn = this.employee?.Employee?.NameEn;
      mobile = this.employee?.Employee?.Mobile;
      barcode = this.employee?.Employee?.Barcode;
      address = this.employee?.Employee?.Address;
      filePath = this.employee?.Employee?.FilePath;
      fileSize = this.employee?.Employee?.FileSize;
      fileType = this.employee?.Employee?.FileType;
      branchId = this.employee?.Employee?.BranchId;
      roleGroupId = this.employee?.User?.RoleGroupId || null;
      password = this.employee?.Employee?.Password;
      lastName = this.employee?.Employee?.LastName;
      isCashier = this.employee?.Employee?.IsCashier;
      jobNameId = this.employee?.Employee?.JobNameId;
      date = new Date(this.employee?.Employee?.Date);
      divisionId = this.employee?.Employee?.DivisionId;
      gender = this.employee?.Employee?.Gender || null;
      pricePolicyId = this.employee?.User?.PricePolicyId || null;
      pricePolicyName = this.employee?.User?.PricePolicyName;
      secondName = this.employee?.Employee?.SecondName;
      basicSalary = this.employee?.Employee?.BasicSalary;
      identityType = this.employee?.Employee?.IdentityType;
      statusId = this.employee?.Employee?.StatusId || null;
      possibilityOfAddingDiscount =
        this.employee?.Employee?.PossibilityOfAddingDiscount;
      canShowLoans = this.employee?.Employee?.CanShowLoans;
      maritalStatus = this.employee?.Employee?.MaritalStatus;
      storageId = this.employee?.Employee?.StorageId || null;
      highestAcademicQualification =
        this.employee?.Employee?.HighestAcademicQualification;
      annualVacDays = this.employee?.Employee?.AnnualVacDays;
      currencyId = this.employee?.Employee?.CurrencyId || null;
      contractPeriod = this.employee?.Employee?.ContractPeriod;
      identityNumber = this.employee?.Employee?.IdentityNumber;
      treasuryId = this.employee?.Employee?.TreasuryId || null;
      sectoionId = this.employee?.Employee?.SectoionId || null;
      birthDate = new Date(this.employee?.Employee?.BirthDate);
      possibilityOfChangingThePrice =
        this.employee?.Employee?.PossibilityOfChangingThePrice;
      possibilityOfChangingPaymentType =
        this.employee?.Employee?.PossibilityOfChangingPaymentType;
      possibilityOfSaleByMinus =
        this.employee?.Employee?.PossibilityOfSaleByMinus;
      isUserLogin = this.employee?.User?.UserName ? true : false;
      bankAccountId = this.employee?.Employee?.BankAccountId || null;
      nationalityId = this.employee?.Employee?.NationalityId || null;
      specializationId = this.employee?.Employee?.SpecializationId || null;
      identityEndDate = new Date(this.employee?.Employee?.IdentityEndDate);
      isSalesRepresentative = this.employee?.Employee?.IsSalesRepresentative;
      dealingWithCustomersId = this.employee?.Employee?.DealingWithCustomersId;
      identityCreationDate = new Date(
        this.employee?.Employee?.IdentityCreationDate
      );
      contractStartDate = this.employee?.Employee?.ContractStartDate
        ? new Date(this.employee?.Employee?.ContractStartDate)
        : null;
      startDate = this.employee?.Employee?.StartDate
        ? new Date(this.employee?.Employee?.StartDate)
        : null;

      contractEndDate = this.employee?.Employee?.ContractEndDate
        ? new Date(this.employee?.Employee?.ContractEndDate)
        : null;
      fileDescription = this.employee?.Employee?.FileDescription;
      paymentType = this.employee?.Employee?.PaymentType;
      id = this.employee?.Employee?.Id;
      roleId = this.employee?.User?.RoleId;
      // passwordHash = this.employee?.User?.PasswordHash;
      userName = this.employee?.User?.UserName;
      roleName = this.employee?.User?.RoleName;
      employeeId = this.employee?.User?.EmployeeId;
      companyId = this.employee?.User?.CompanyId;
      active = this.employee?.User?.Active;
      possibilityOfGiveBonus = this.employee?.Employee?.PossibilityOfGiveBonus;
      branches = this.employee?.User?.Branches?.map(
        (el: any) => el.UserBranchId
      );
      this.userBranches = this.employee?.User?.Branches?.map((obj: any) => {
        return {
          nameAr: obj?.NameAr,
          nameEn: obj?.NameEn,
          branchName: obj?.BranchName,
          userBranchId: obj?.UserBranchId,
          userBranchName: obj?.UserBranchName,
        };
      });
    }
    this.employeeForm = this.fb.group({
      id: [id],
      sno: [sno],
      iban: [iban],
      date: [date],
      title: [title],
      phone: [phone],
      email: [email],
      jobId: [jobId],
      nameEn: [nameEn],
      gender: [gender],
      mobile: [mobile],
      barcode: [barcode],
      address: [address],
      filePath: [filePath],
      fileSize: [fileSize],
      lastName: [lastName],
      fileType: [fileType],
      branchId: [branchId],
      statusId: [statusId],
      password: [password],
      firstName: [firstName],
      jobNameId: [jobNameId],
      storageId: [storageId],
      birthDate: [birthDate],
      isCashier: [isCashier],
      startDate: [startDate],
      divisionId: [divisionId],
      employeeNo: [employeeNo],
      secondName: [secondName],
      treasuryId: [treasuryId],
      currencyId: [currencyId],
      sectoionId: [sectoionId],
      paymentType: [paymentType, [Validators.required]],
      isUserLogin: [isUserLogin],
      basicSalary: [basicSalary],
      identityType: [identityType],
      annualVacDays: [annualVacDays],
      maritalStatus: [maritalStatus],
      bankAccountId: [bankAccountId],
      nationalityId: [nationalityId],
      contractPeriod: [contractPeriod],
      identityNumber: [identityNumber],
      fileDescription: [fileDescription],
      contractEndDate: [contractEndDate],
      identityEndDate: [identityEndDate],
      specializationId: [specializationId],
      contractStartDate: [contractStartDate],
      nameAr: [nameAr, [Validators.required]],
      identityCreationDate: [identityCreationDate],
      isSalesRepresentative: [isSalesRepresentative],
      possibilityOfGiveBonus: [possibilityOfGiveBonus],
      dealingWithCustomersId: [dealingWithCustomersId],
      possibilityOfAddingDiscount: [possibilityOfAddingDiscount],
      canShowLoans: [canShowLoans],
      highestAcademicQualification: [highestAcademicQualification],
      possibilityOfChangingThePrice: [possibilityOfChangingThePrice],
      possibilityOfChangingPaymentType: [possibilityOfChangingPaymentType],
      possibilityOfSaleByMinus: [possibilityOfSaleByMinus],
      showEmpAsSalesMan: [showEmpAsSalesMan],
      possibilityOfTransferByMinus: [possibilityOfTransferByMinus],
      isSuperVisor: [isSuperVisor],
      superVisorId: [superVisorId],
      superVisorName: [superVisorName],
      user: this.fb.group({
        id: [userId],
        roleId: [roleId],
        active: [active],
        userName: [userName],
        roleName: [roleName],
        branches: [branches],
        companyId: [companyId],
        employeeId: [employeeId],
        roleGroupId: [roleGroupId],
        roleGroupName: [roleGroupName],
        newPassword: [newPassword],
        passwordHash: [passwordHash],
        pricePolicyId: [pricePolicyId],
        pricePolicyName: [pricePolicyName],
      }),
    });
  }

  createUser(ev: any): void {
    if (ev.target.checked) {
      this.setValidator('userName');
      this.setValidator('roleId');
      this.setValidator('branches');
    } else {
      this.clearValidator('userName');
      this.clearValidator('roleId');
      this.clearValidator('branches');
    }
  }

  setValidator(controlName: string): void {
    this.employeeForm
      .get('user')!
      .get(controlName)
      ?.setValidators([Validators.required]);
    this.employeeForm.get('user')!.get(controlName)?.updateValueAndValidity();
  }

  clearValidator(controlName: string): void {
    this.employeeForm.get('user')!.get(controlName)?.clearValidators();
    this.employeeForm.get('user')!.get(controlName)?.updateValueAndValidity();
  }

  SelectedBranch(ev: any): void {
    this.userBranches = ev?.map((obj: any) => {
      return {
        nameAr: obj?.NameAr,
        nameEn: obj?.NameEn,
        branchName: obj?.NameAr,
        userBranchId: obj?.Id,
        userBranchName: obj?.NameAr,
      };
    });
  }

  SelectedPricingPolicy(ev: any): void {
    this.employeeForm
      .get('user')!
      .patchValue({ pricePolicyName: ev?.NameAr || null });
  }
  onFileSelected(file: File): void {
    if (!file) {
      this.toast.show('لم يتم تحديد ملف', { classname: Toast.error });
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    this.loadingService.start();

    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPos_UploadEmployeeData/UploadEmployeeNewData`,
          formData
        )
        .pipe(
          tap((res) => {
            this.loadingService.stop();
            if (res?.IsSuccess) {
              this.toast.show(Toast.added, { classname: Toast.success });
            } else {
              this.toast.show(Toast.error, { classname: Toast.error });
            }
          })
        )
    ).catch(() => {
      this.loadingService.stop();
    });
  }

  changeIsSalesPerson(ev: any): void {
    if (!ev.target.checked) {
      this.employeeForm.patchValue({
        showEmpAsSalesMan: null,
      });
    }
  }

  selectedSupervisor(ev: any): void {
    this.employeeForm.patchValue({
      superVisorName: ev?.NameAr || ev?.NameEn || null,
    });
  }

  submit(): void {
    let formValue = {
      ...this.employeeForm.value,
      password: this.employeeForm.value.user.passwordHash,
      date: this.helpers.formatDate(this.employeeForm.value.date),
      phone: this.employeeForm.value?.phone?.e164Number,
      mobile: this.employeeForm.value?.mobile?.e164Number,
      birthDate: this.helpers.formatDate(this.employeeForm.value.birthDate),
      identityEndDate: this.helpers.formatDate(
        this.employeeForm.value.identityEndDate
      ),
      identityCreationDate: this.helpers.formatDate(
        this.employeeForm.value.identityCreationDate
      ),
    };
    if (formValue.user?.branches?.length) {
      formValue.user.branches = this.userBranches;
    }
    this.helpers.cleanNullValues(formValue);
    this.loadingService.start();
    if (this.employee) {
      firstValueFrom(
        this.dataService
          .put(
            `${apiUrl}/ExtraAndPOS_Employee/UpdateEmployeeNew?id=${this.employee?.Employee.Id}`,
            formValue
          )
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.loadingService.stop();
                this.toast.show(Toast.updated, {
                  classname: Toast.success,
                });
                this.router.navigateByUrl('/employee-card');
              }
            })
          )
      );
      return;
    } else {
      firstValueFrom(
        this.dataService
          .post(`${apiUrl}/ExtraAndPOS_Employee/CreateNewEmployee`, formValue)
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.loadingService.stop();
                this.toast.show(Toast.added, {
                  classname: Toast.success,
                });
                this.router.navigateByUrl('/employee-card');
              }
            })
          )
      );
    }
  }
}
