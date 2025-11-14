import { ChangeDetectorRef, Component, ElementRef, inject, Input, OnInit, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, Validators, FormArray } from '@angular/forms';
import { firstValueFrom, tap } from 'rxjs';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { TranslateModule } from '@ngx-translate/core';
import { NgbNavModule, NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { apiUrl } from '@constants/api.constant';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { Toast } from '@enums/toast.enum';
import { FileUploadComponent } from '@components/file-upload/file-upload.component';
import { ContractAllowanceComponent } from '../../contract-allowance/contract-allowance.component';

@Component({
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    ContractAllowanceComponent,
    TranslateModule,
    NgbNavModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    FileUploadComponent,
    SubmitButtonComponent,
  ],
  selector: 'app-add-contract',
  templateUrl: './add-contract.component.html',
})
export class AddContractComponent implements OnInit {
  @Input() contract: any;
  formContract: FormGroup;
  currencyData: any[] = [];
  workCardData: any[] = [];
  allowanceData: any[] = [];
  allowanceTypeData: any[] = [];
  allowanceValueTypeData: any[] = [];
  allowancePaidTimes: any[] = [];
  jobData: any[] = [];
  employeeData: any[] = [];
  branchData: any[] = [];
  submitted = false;
  isEdit = false;
  periodReadOnly = false;
  displayOperation = false;
  currentContractId: any;
  uploadedFiles: any[] = [];
  @ViewChild('formElement') formElement!: ElementRef;
  @ViewChild('branch') branch!: ElementRef;
  @ViewChild('empName') empName!: ElementRef;
  @ViewChild('job') job!: ElementRef;
  @ViewChild('division') division!: ElementRef;
  @ViewChild('fileUpload') fileUpload!: ElementRef;
  EmployeeByTermApi = `${apiUrl}/XtraAndPOS_EmployeeContract/SearchtEmployeeByTrim`;

  fb = inject(FormBuilder);
  toast = inject(ToastService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  loadingService = inject(LoadingService);
  activeDrawer = inject(NgbActiveOffcanvas);
  cdRef = inject(ChangeDetectorRef);
  constructor() {
    this.formContract = this.createForm();
  }

  createForm(): FormGroup {
    return this.fb.group({
      branchId: [null],
      employeeId: [null, Validators.required],
      jobId: [null],
      divisionId: [null],
      contractNo: [null, Validators.required],
      contractStartDate: [null, Validators.required],
      contractPeriod: [null, Validators.required],
      contractEndDate: [null, Validators.required],
      basicSalary: [null, Validators.required],
      currencyId: [1],
      workCardId: [null, Validators.required],
      allowances: this.fb.array([]),
      statusId: [1],
      fileName: [null],
      operation: [''],
    });
  }

  get allowances(): FormArray {
    return this.formContract.get('allowances') as FormArray;
  }

  addAllowance(): void {
    const allowanceGroup = this.fb.group({
      allowanceId: [null],
      allowanceType: [null],
      allowanceValueType: [null],
      allowanceValue: [null],
      allowancePaidTimeId: [null],
    });
    this.allowances.push(allowanceGroup);
  }

  removeAllowance(index: number): void {
    this.allowances.removeAt(index);
  }

  ngOnInit(): void {
    this.isEdit = !!this.contract;
    this.getData();
    if (this.contract) this.setEdit(this.contract);
  }

  getData(): void {
    this.loadingService.start();

    firstValueFrom(
      this.dataService.get(`${apiUrl}/XtraAndPOS_EmployeeContract/EmployeeContractInit`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.workCardData = res.Obj.card;
            this.branchData = res.Obj.branch;
            this.allowanceData = res.Obj.allowanceData;
            this.employeeData = res.Obj.emp;
            this.currencyData = res.Obj.Currencies;
            const defaultCur = this.currencyData.find((r) => r.IsDefault === true);
            if (defaultCur) this.formContract.get('currencyId')?.setValue(defaultCur.Id);
            this.jobData = res.Obj.jobDif;
            this.loadingService.stop();
          }
        })
      )
    );

    firstValueFrom(
      this.dataService.get(`${apiUrl}/XtraAndPOS_LookUps/GetAllowancePaidTimes`).pipe(
        tap((res) => (this.allowancePaidTimes = res))
      )
    );

    firstValueFrom(
      this.dataService.get(`${apiUrl}/XtraAndPOS_LookUps/GetAllowanceTypes`).pipe(
        tap((res) => (this.allowanceTypeData = res))
      )
    );

    firstValueFrom(
      this.dataService.get(`${apiUrl}/XtraAndPOS_LookUps/GetAllowanceValueTypes`).pipe(
        tap((res) => (this.allowanceValueTypeData = res))
      )
    );
  }

  setEdit(contract: any): void {
    this.currentContractId = contract.Id;
    this.formContract.patchValue({
      branchId: contract.BranchId,
      employeeId: contract.EmployeeId,
      jobId: contract.JobId,
      divisionId: contract.DivisionId,
      contractNo: contract.ContractNo,
      contractStartDate: new Date(contract.ContractStartDate),
      contractPeriod: contract.ContractPeriod,
      contractEndDate: new Date(contract.ContractEndDate),
      basicSalary: contract.BasicSalary,
      currencyId: contract.CurrencyId,
      workCardId: contract.WorkCardId,
      statusId: contract.StatusId,
      operation: '',
    });

    if (contract.Allowances && contract.Allowances.length > 0) {
      contract.Allowances.forEach((allowance: any) => {
        this.allowances.push(
          this.fb.group({
            allowanceId: [allowance.AllowanceId],
            allowanceType: [allowance.AllowanceTypeId],
            allowanceValueType: [allowance.AllowanceValueTypeId],
            allowanceValue: [allowance.AllowanceValue],
            allowancePaidTimeId: [allowance.AllowancePaidTimeId],
          })
        );
      });
    } else {
      this.addAllowance(); // Add one empty allowance row for new entries
    }

    this.periodReadOnly = true;
    this.focusOnForm();
    this.cdRef.detectChanges();
  }

  focusOnForm(): void {
    if (this.formElement && this.formElement.nativeElement) {
      this.formElement.nativeElement.scrollIntoView({ behavior: 'smooth' });
      this.formElement.nativeElement.focus();
    }
  }

  getBranch(id: any): any {
    return this.branchData.find((r) => r.Id === id);
  }

  getEmployee(id: any): any {
    return this.employeeData.find((r) => r.Id === id);
  }

  getJob(id: any): any {
    return this.jobData.find((r) => r.Id === id);
  }

  contractStartDateChange(event: any): void {
    const addedYears = Number(event?.value);
    const startDate = this.formContract.get('contractStartDate')?.value;
    if (startDate && addedYears) {
      const date = new Date(startDate);
      const endDate = new Date(date);
      endDate.setFullYear(date.getFullYear() + addedYears);
      this.formContract.get('contractEndDate')?.setValue(new Date(endDate));
    }
  }

  onchangeStatDate(): void {
    this.periodReadOnly = true;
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
        .post(`${apiUrl}/XtraAndPos_UploadEmployeeData/UploadContractNewData`, formData)
        .pipe(
          tap((res) => {
            this.loadingService.stop();
            if (res?.IsSuccess) {
              this.toast.show(Toast.added, { classname: Toast.success });
              this.activeDrawer.close(true);
              this.resetFormFields();
            } else {
              this.toast.show(Toast.error, { classname: Toast.error });
            }
          })
        )
    ).catch(() => {
      this.loadingService.stop();
    });
  }

  onSubmit(): void {
    this.submitted = true;
    if (this.formContract.invalid) {
      this.toast.show('ادخل البيانات المطلوبة', { classname: Toast.error });
      return;
    }

    const formValue = {
      ...this.formContract.value,
      contractStartDate: this.helpers.formatDate(this.formContract.value.contractStartDate),
      contractEndDate: this.helpers.formatDate(this.formContract.value.contractEndDate),
    };
    this.helpers.cleanNullValues(formValue);
    this.loadingService.start();

    if (this.isEdit) {
      firstValueFrom(
        this.dataService
          .put(
            `${apiUrl}/XtraAndPOS_EmployeeContract/UpdateEmployeeContractService?id=${this.currentContractId}`,
            formValue
          )
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.loadingService.stop();
                this.toast.show(Toast.updated, { classname: Toast.success });
                this.activeDrawer.close(true);
                this.resetFormFields();
              }
            })
          )
      );
    } else {
      firstValueFrom(
        this.dataService
          .post(`${apiUrl}/XtraAndPOS_EmployeeContract/CreateEmployeeContractService`, formValue)
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.loadingService.stop();
                this.toast.show(Toast.added, { classname: Toast.success });
                this.activeDrawer.close(true);
                this.resetFormFields();
              }
            })
          )
      );
    }
  }

  selectEmployee(emp: any): void {
    this.formContract.get('jobId')?.setValue(emp.JobId);
    this.formContract.get('employeeId')?.setValue(emp.Id);
    this.formContract.get('divisionId')?.setValue(emp.DivisionId);
  }

  resetFormFields(): void {
    this.empName.nativeElement.value = '';
    this.branch.nativeElement.value = '';
    this.job.nativeElement.value = '';
    this.division.nativeElement.value = '';
    this.formContract.get('statusId')?.setValue(1);
    this.periodReadOnly = false;
    this.uploadedFiles = [];
    this.submitted = false;
    this.allowances.clear();
    this.addAllowance();
  }
}