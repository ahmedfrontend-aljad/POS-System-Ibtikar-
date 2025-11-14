import { CommonModule } from '@angular/common';
import { Component, inject, Input, OnInit } from '@angular/core';
import {
  FormArray,
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import {
  contracts,
  currenciesApi,
  nationalitiesApi,
} from '@constants/api.constant';
import { NgbNavModule, NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { ToastService } from '@services/toast-service';
import { firstValueFrom, tap } from 'rxjs';
import { ContractEditorComponent } from '../contract-editor/contract-editor.component';

interface ContractInitResponse {
  clients: any[];
  buildings: any[];
  currencies: any[];
  salesMen: any[];
  units: any[];
  accounts: any[];
}

@Component({
  selector: 'app-add-contract',
  standalone: true,
  imports: [
    TranslateModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    SubmitButtonComponent,
    EbtikarSelectComponent,
    CommonModule,
    FormsModule,
    RouterLink,
    NgbNavModule,
  ],
  templateUrl: './add-contract.component.html',
})
export class AddContractComponent implements OnInit {
  private readonly _dataService = inject(DataService);
  private readonly _formBuilder = inject(FormBuilder);
  readonly _helpersService = inject(HelpersService);
  private readonly _loadingService = inject(LoadingService);
  readonly _ngbOffcanvas = inject(NgbOffcanvas);
  readonly _toastService = inject(ToastService);
  readonly _translateService = inject(TranslateService);
  readonly _activatedRoute = inject(ActivatedRoute);
  readonly _router = inject(Router);

  @Input() contract?: any;
  contractForm!: FormGroup;
  contracts: any[] = [];

  contractInitData: ContractInitResponse = {
    clients: [],
    buildings: [],
    currencies: [],
    salesMen: [],
    units: [],
    accounts: [],
  };

  nationalities: any[] = [];
  currencies: any[] = [];

  ContractTypes = [
    { Id: '1', name: 'شهري' },
    { Id: '2', name: 'سنوي' },
  ];

  paymentFrequencyOptions = [
    { Id: '1', name: 'شهري' },
    { Id: '2', name: 'ربع سنوي' },
    { Id: '3', name: 'نصف سنوي' },
    { Id: '4', name: 'سنوي' },
  ];

  async ngOnInit() {
    this.initForm();
    await this.getContractInitData();
    this.getNationalities();
    this.getCurrencies();

    const contractId = this._activatedRoute.snapshot.paramMap.get('id');
    if (contractId) {
      await this.loadContractData(+contractId);
    }
  }

  initForm(): void {
    this.contractForm = this._formBuilder.group({
      id: [0],
      clientId: [0, Validators.required],
      nationalityId: [0],
      nationalID: [0, Validators.required],
      phoneNo: [0, Validators.required],
      buildingId: [0, Validators.required],
      unitId: [0, Validators.required],
      area: [0],
      description: [''],
      salesManId: [0],
      lessor: [null, Validators.required],
      commercialName: [''],
      rentalPurpose: [''],
      numberOfResidents: [0],
      contractNumber: ['', Validators.required],
      notes: [''],
      contractType: [null, Validators.required],
      startDate: ['', Validators.required],
      endDate: ['', Validators.required],
      rentValue: [0, Validators.required],
      discountValue: [0],
      securityDeposit: [0],
      electricityConsumption: [0],
      waterConsumption: [0],
      taxRate: [0],
      taxValue: [{ value: 0, disabled: true }],
      finalValue: [{ value: 0, disabled: true }],
      officePrice: [0, Validators.required],
      currencyId: [null, Validators.required],
      annualRenewalAmount: [0],
      lastElectricityMeterReading: [0],
      lastWaterMeterReading: [0],
      apartmentSecurity: [0],
      revenueAccountId: [0],
      discountsAccountId: [0],
      contractFeesRevenueAccountId: [0],
      commissionRevenueAccountId: [0],
      otherFeesRevenueAccountId: [0],
      securityRevenueAccountId: [0],
      taxRevenueAccountId: [0],
      isContractWrittenAndAuthenticated: [false],
      isSentToCertification: [false],
      isReceivedFromCertification: [false],
      isDeliveredToClient: [false],
      isReceivedSignedFromBothParties: [false],
      contractTerminationConditions: [''],
      attachedFile: [''],
      payments: this._formBuilder.array([
        this._formBuilder.group({
          frequency: [null, Validators.required],
          firstDueDate: [null, Validators.required],
          numberOfPayments: [{ value: 0, disabled: true }],
          firstPayment: [{ value: 0, disabled: true }],
        }),
      ]),
      installments: this._formBuilder.array([]),
    });

    this.setupValueChangeListeners();
  }

  submit(): void {
    if (this.contractForm.invalid) {
      this._toastService.show('من فضلك املأ جميع الحقول المطلوبة بشكل صحيح', {
        classname: 'bg-danger text-white',
        delay: 5000,
      });
      this.contractForm.markAllAsTouched();
      return;
    }

    const rawData = this.contractForm.getRawValue();
    const payload = this.prepareDataForSubmission(rawData);

    this._loadingService.start();

    const isUpdate = payload.id && payload.id > 0;
    const request$ = isUpdate
      ? this._dataService.put(`${contracts}/UpdateContract`, payload)
      : this._dataService.post(`${contracts}/CreateContract`, payload);

    firstValueFrom(request$)
      .then((res: any) => {
        this._loadingService.stop();
        if (res?.IsSuccess) {
          const successMessage = isUpdate
            ? 'تم تعديل العقد بنجاح'
            : 'تمت إضافة العقد بنجاح';
          this._toastService.show(successMessage, {
            classname: 'bg-success text-dark',
            delay: 5000,
          });
          this._router.navigateByUrl('/contracts');
        } else {
          const errorMessage = res?.Message || 'حدث خطأ غير متوقع ';
          this._toastService.show(errorMessage, {
            classname: 'bg-danger text-white',
            delay: 5000,
          });
        }
      })
      .catch((error) => {
        this._loadingService.stop();
        console.error('Submission failed with error:', error);
        const validationErrors = error?.error?.errors;
        if (validationErrors) {
          const errorMessages = Object.values(validationErrors)
            .reduce((acc: string[], val: any) => acc.concat(val), [])
            .join('\n');
          this._toastService.show(`فشل التحقق من البيانات:\n${errorMessages}`, {
            classname: 'bg-danger text-white',
            delay: 7000,
          });
        } else {
          this._toastService.show('خطـ برجاء معاودة المحاولة', {
            classname: 'bg-danger text-white',
            delay: 5000,
          });
        }
      });
  }

  private prepareDataForSubmission(data: any): any {
    const preparedData = { ...data };
    const formatToISO = (date: any) =>
      date ? new Date(date).toISOString() : null;

    preparedData.startDate = formatToISO(preparedData.startDate);
    preparedData.endDate = formatToISO(preparedData.endDate);

    if (preparedData.payments && Array.isArray(preparedData.payments)) {
      preparedData.payments = preparedData.payments.map((p: any) => {
        return {
          id: 0,
          paymentName: 'string',
          amount: Number(p.firstPayment) || 0,
          dueDate: formatToISO(p.firstDueDate),
          notes: 'string',
          frequency: Number(p.frequency) || 0,
          firstPayment: Number(p.firstPayment) || 0,
          firstDueDate: formatToISO(p.firstDueDate),
          numberOfPayments: Number(p.numberOfPayments) || 0,
        };
      });
    } else {
      preparedData.payments = [];
    }

    preparedData.contractType = Number(preparedData.contractType) || 0;

    const numericFields = [
      'id',
      'clientId',
      'nationalityId',
      'buildingId',
      'unitId',
      'area',
      'salesManId',
      'numberOfResidents',
      'rentValue',
      'discountValue',
      'securityDeposit',
      'electricityConsumption',
      'taxRate',
      'waterConsumption',
      'finalValue',
      'officePrice',
      'currencyId',
      'annualRenewalAmount',
      'lastElectricityMeterReading',
      'lastWaterMeterReading',
      'apartmentSecurity',
      'revenueAccountId',
      'discountsAccountId',
      'contractFeesRevenueAccountId',
      'commissionRevenueAccountId',
      'otherFeesRevenueAccountId',
      'securityRevenueAccountId',
      'taxRevenueAccountId',
    ];
    numericFields.forEach((field) => {
      preparedData[field] =
        preparedData[field] != null ? Number(preparedData[field]) : 0;
    });

    const selectedLessor = this.contractInitData.clients.find(
      (c: any) => c.Id === preparedData.lessor
    );
    preparedData.lessor = selectedLessor ? selectedLessor.NameAr : '';

    const booleanFields = [
      'isContractWrittenAndAuthenticated',
      'isSentToCertification',
      'isReceivedFromCertification',
      'isDeliveredToClient',
      'isReceivedSignedFromBothParties',
    ];
    booleanFields.forEach((field) => {
      preparedData[field] = !!preparedData[field];
    });

    delete preparedData.installments;
    delete preparedData.taxValue;

    return preparedData;
  }

  get payments(): FormArray {
    return this.contractForm.get('payments') as FormArray;
  }

  get installments(): FormArray {
    return this.contractForm.get('installments') as FormArray;
  }

  setupValueChangeListeners(): void {
    const fieldsToWatch = [
      'rentValue',
      'officePrice',
      'apartmentSecurity',
      'taxRate',
      'discountValue',
    ];

    fieldsToWatch.forEach((fieldName) => {
      this.contractForm.get(fieldName)?.valueChanges.subscribe(() => {
        this.updateFinalAmount();
        this.calculateInstallments();
      });
    });

    const paymentGroup = this.payments.at(0);
    if (paymentGroup) {
      paymentGroup.get('frequency')?.valueChanges.subscribe(() => {
        this.calculateInstallments();
      });
      paymentGroup.get('firstDueDate')?.valueChanges.subscribe(() => {
        this.calculateInstallments();
      });
    }
  }

  updateFinalAmount() {
    const rentValue = +this.contractForm.get('rentValue')?.value || 0;
    const officePrice = +this.contractForm.get('officePrice')?.value || 0;
    const apartmentSecurity =
      +this.contractForm.get('apartmentSecurity')?.value || 0;
    const taxRate = +this.contractForm.get('taxRate')?.value || 0;
    const discountValue = +this.contractForm.get('discountValue')?.value || 0;

    const totalBeforeTax = rentValue + officePrice + apartmentSecurity;
    const taxValue = (totalBeforeTax * taxRate) / 100;
    const finalAmount = totalBeforeTax + taxValue - discountValue;

    this.contractForm.get('taxValue')?.setValue(taxValue.toFixed(2));
    this.contractForm.get('finalValue')?.setValue(finalAmount.toFixed(2));
  }

  calculateInstallments(): void {
    const paymentGroup = this.payments.at(0) as FormGroup;
    if (!paymentGroup) return;

    const frequency = paymentGroup.get('frequency')?.value;
    const firstDueDateStr = paymentGroup.get('firstDueDate')?.value;
    const finalValue = +this.contractForm.get('finalValue')?.value;
    const installmentsArray = this.installments;

    if (!frequency || !firstDueDateStr || !finalValue || finalValue <= 0) {
      installmentsArray.clear();
      paymentGroup.get('numberOfPayments')?.setValue(0);
      paymentGroup.get('firstPayment')?.setValue(0);
      return;
    }

    const firstDueDate = new Date(firstDueDateStr);
    let numberOfPayments = 0;
    let monthsToAdd = 0;

    switch (String(frequency)) {
      case '1':
        numberOfPayments = 12;
        monthsToAdd = 1;
        break;
      case '2':
        numberOfPayments = 4;
        monthsToAdd = 3;
        break;
      case '3':
        numberOfPayments = 2;
        monthsToAdd = 6;
        break;
      case '4':
        numberOfPayments = 1;
        monthsToAdd = 12;
        break;
      default:
        installmentsArray.clear();
        return;
    }

    if (numberOfPayments === 0) return;

    const installmentAmount = finalValue / numberOfPayments;
    paymentGroup.get('numberOfPayments')?.setValue(numberOfPayments);
    paymentGroup.get('firstPayment')?.setValue(installmentAmount.toFixed(2));

    installmentsArray.clear();
    for (let i = 0; i < numberOfPayments; i++) {
      const dueDate = new Date(firstDueDate);
      dueDate.setMonth(dueDate.getMonth() + i * monthsToAdd);
      installmentsArray.push(
        this._formBuilder.group({
          installmentNumber: [i + 1],
          amount: [installmentAmount.toFixed(2)],
          dueDate: [dueDate.toISOString().split('T')[0]],
        })
      );
    }
  }

  async getContractInitData() {
    this._loadingService.start();
    try {
      const res: any = await firstValueFrom(
        this._dataService.get(`${contracts}/ContractInit`)
      );
      if (res.IsSuccess) {
        console.log(res);
        
        this.contractInitData = {
          clients: res.Obj.clients || [],
          buildings: res.Obj.buildings || [],
          currencies: res.Obj.currencies || [],
          salesMen: res.Obj.salesMen || [],
          units: res.Obj.units || [],
          accounts: res.Obj.accounts || [],
        };
      }
    } catch (error) {
      console.error('Failed to get contract init data', error);
      this._toastService.show('فشل تحميل البيانات الأولية للعقد', {
        classname: 'bg-danger text-white',
      });
    } finally {
      this._loadingService.stop();
    }
  }

  async loadContractData(id: number) {
    this._loadingService.start();
    try {
      const res: any = await firstValueFrom(
        this._dataService.get(`${contracts}/GetContractById?id=${id}`)
      );
      if (res?.IsSuccess && res.Obj) {
        const contractDataCamelCase = this.convertKeysToCamelCase(res.Obj);
        this.contract = contractDataCamelCase;
        this.contractForm.patchValue(contractDataCamelCase);
      } else {
        this._toastService.show('فشل تحميل بيانات العقد.', {
          classname: 'bg-danger text-white',
        });
      }
    } catch (err) {
      console.error('An error occurred while loading contract data:', err);
      this._toastService.show('حدث خطأ أثناء تحميل البيانات.', {
        classname: 'bg-danger text-white',
      });
    } finally {
      this._loadingService.stop();
    }
  }

  private convertKeysToCamelCase(obj: any): any {
    if (Array.isArray(obj)) {
      return obj.map((v) => this.convertKeysToCamelCase(v));
    } else if (
      obj !== null &&
      typeof obj === 'object' &&
      obj.constructor === Object
    ) {
      return Object.keys(obj).reduce((result, key) => {
        const newKey = key.charAt(0).toLowerCase() + key.slice(1);
        result[newKey] = this.convertKeysToCamelCase(obj[key]);
        return result;
      }, {} as any);
    }
    return obj;
  }

  getNationalities(): void {
    this._dataService
      .get(`${nationalitiesApi}/GetNationalityService`)
      .subscribe({
        next: (res: any) => {
          if (res?.Obj?.nationality && Array.isArray(res.Obj.nationality)) {
            this.nationalities = res.Obj.nationality.map((item: any) => ({
              nationalityId: item.Id,
              label: item.NameAr,
            }));
          } else {
            this.nationalities = [];
          }
        },
        error: (err) => console.error('Error loading nationalities:', err),
      });
  }

  getCurrencies(): void {
    firstValueFrom(
      this._dataService.get(`${currenciesApi}/CurrencyInit`).pipe(
        tap((res) => {
          const data = res?.Obj?.Currencies;
          if (Array.isArray(data)) {
            this.currencies = data.map((item: any) => ({
              Id: item.Id,
              NameAr: item.NameAr,
            }));
          } else {
            this.currencies = [];
          }
        })
      )
    );
  }

  openContractDrawer(contract?: any): void {
    const offCanvasRef = this._ngbOffcanvas.open(ContractEditorComponent, {
      position: this._translateService.currentLang === 'ar' ? 'start' : 'end',
      scroll: true,
      panelClass: 'w-100',
    });
    offCanvasRef.componentInstance.contract = contract;
    offCanvasRef.result.then(async (result) => {
      if (result) {
        this.contracts = this._helpersService.getContracts();
      }
    });
  }

  onFileChange(event: any): void {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        const base64String = (reader.result as string).split(',')[1];
        this.contractForm.patchValue({
          attachedFile: base64String,
        });
      };
      reader.readAsDataURL(file);
    }
  }
}
