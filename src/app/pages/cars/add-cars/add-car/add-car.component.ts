import { Component, inject, Input, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { carsApi } from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { ToastService } from '@services/toast-service';
import { firstValueFrom, tap } from 'rxjs';

@Component({
  selector: 'app-add-car',
  standalone: true,
  imports: [
    EbtikarSelectComponent,
    ReactiveFormsModule,
    TranslateModule,
    EbtikarInputComponent,
    SubmitButtonComponent,
  ],
  templateUrl: './add-car.component.html',
})
export class AddCarComponent implements OnInit {
  @Input() car: any;
  carForm: FormGroup;
  carsModels = [
    {
      name: 'Corolla',
      value: 1,
    },
    {
      name: 'Camry',
      value: 2,
    },
    {
      name: 'Hyundai',
      value: 3,
    },
    {
      name: 'Honda',
      value: 4,
    },
    {
      name: 'mitsubishi',
      value: 5,
    },
  ];
  carsTypes = [
    { name: 'Sedan', value: 1 },
    { name: 'Hatchback', value: 2 },
    { name: 'SUV', value: 3 },
    { name: 'Coupe', value: 4 },
    { name: 'Convertible', value: 5 },
    { name: 'Wagon', value: 6 },
    { name: 'Pickup', value: 7 },
    { name: 'Van', value: 8 },
    { name: 'Minivan', value: 9 },
    { name: 'Crossover', value: 10 },
    { name: 'SportsCar', value: 11 },
    { name: 'Luxury', value: 12 },
    { name: 'Electric', value: 13 },
  ];
  carsColors = [
    { name: 'White', value: 1 },
    { name: 'Black', value: 2 },
    { name: 'Silver', value: 3 },
    { name: 'Gray', value: 4 },
    { name: 'Blue', value: 5 },
    { name: 'Red', value: 6 },
    { name: 'Green', value: 7 },
    { name: 'Yellow', value: 8 },
    { name: 'Orange', value: 9 },
    { name: 'Brown', value: 10 },
    { name: 'Gold', value: 11 },
    { name: 'Beige', value: 12 },
    { name: 'Purple', value: 13 },
    { name: 'Pink', value: 14 },
    { name: 'Maroon', value: 15 },
    { name: 'Navy', value: 16 },
  ];

  Status = [
    { name: 'On', value: 1 },
    { name: 'Off', value: 2 },
  ];

  Types = [
    { name: 'full', value: 1 },
    { name: 'Other', value: 2 },
  ];


  fb = inject(FormBuilder);
  toast = inject(ToastService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  activeDrawer = inject(NgbActiveOffcanvas);
  loadingService = inject(LoadingService);

  ngOnInit(): void {
    this.initForm();
    this.getPageInit();
  }

  getPageInit(): void {
    firstValueFrom(
      this.dataService.get(`${carsApi}/CarInit`).pipe(
        tap((res) => {
          if (res.IsSuccess && !this.car) {
            this.carForm.patchValue({ code: `${res.Obj.No}` });
          }
        })
      )
    );
  }

  initForm(): void {
    let id;
    let branchId;
    let code;
    let nameAr;
    let nameEn;
    let notes;
    let carModel;
    let carType;
    let carColor;
    let paletNo;
    let chasesNo;
    let yearModel;

    let buyCost=0;
    let buyInvoiceNo;
    let taxIdNo;
    let examinationStatus;
    let examinationEndDate= new Date();;
    let licenseStatus;
    let licenseEndDate= new Date();;
    let delegationStatus;
    let delegationEndDate= new Date();;
    let insuranceStatus;
    let insuranceType;
    let insuranceValue;
    let insuranceStartDate= new Date();;
    let insuranceEndDate= new Date();;
    let insuranceInvoiceNo;
    let insuranceTaxIdNo;
    if (this.car) {
      id = this.car.Id;
      branchId = this.car.BranchId;
      code = this.car.Code;
      nameAr = this.car.NameAr;
      nameEn = this.car.NameEn;
      notes = this.car.Notes;
      carModel = this.car.CarModel;
      carType = this.car.CarType;
      carColor = this.car.CarColor;
      paletNo=this.car.PaletNo;
      chasesNo=this.car.ChasesNo;
      yearModel=this.car.YearModel;

      buyCost=this.car.BuyCost;
      buyInvoiceNo=this.car.BuyInvoiceNo;
      taxIdNo=this.car.TaxIdNo;
      examinationStatus=this.car.ExaminationStatus;
      examinationEndDate=new Date( this.car.ExaminationEndDate);
      licenseStatus=this.car.LicenseStatus;
      licenseEndDate=new Date( this.car.LicenseEndDate);
      delegationStatus=this.car.DelegationStatus;
      delegationEndDate=new Date( this.car.DelegationEndDate);
      insuranceStatus=this.car.InsuranceStatus;
      insuranceType=this.car.InsuranceType;
      insuranceValue=this.car.InsuranceValue;
      insuranceStartDate=new Date(this.car.InsuranceStartDate);
      insuranceEndDate=new Date(this.car.InsuranceEndDate);
      insuranceInvoiceNo=this.car.InsuranceInvoiceNo;
      insuranceTaxIdNo=this.car.InsuranceTaxIdNo;

    }
    this.carForm = this.fb.group({
      id: [id],
      branchId: [branchId],
      code: [code],
      nameAr: [nameAr, [Validators.required]],
      nameEn: [nameEn],
      notes: [notes],
      carModel: [carModel],
      carType: [carType],
      carColor: [carColor],
      paletNo:[paletNo],
      chasesNo:[chasesNo],
      yearModel:[yearModel],
      buyCost:[buyCost],
      buyInvoiceNo:[buyInvoiceNo],
      taxIdNo:[taxIdNo],
      examinationStatus:[examinationStatus],
      examinationEndDate:[examinationEndDate],
      licenseStatus:[licenseStatus],
      licenseEndDate:[licenseEndDate],
      delegationStatus:[delegationStatus],
      delegationEndDate:[delegationEndDate],
      insuranceStatus:[insuranceStatus],
      insuranceType:[insuranceType],
      insuranceValue:[insuranceValue],
      insuranceStartDate:[insuranceStartDate],
      insuranceEndDate:[insuranceEndDate],
      insuranceInvoiceNo:[insuranceInvoiceNo],
      insuranceTaxIdNo:[insuranceTaxIdNo],
    });
  }

  submit(): void {
    this.loadingService.start();
    if (this.car) {
      firstValueFrom(
        this.dataService
          .put(`${carsApi}/UpdateCar?id=${this.car.Id}`, this.carForm.value)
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
      this.dataService.post(`${carsApi}/CreateCar`, this.carForm.value).pipe(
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
