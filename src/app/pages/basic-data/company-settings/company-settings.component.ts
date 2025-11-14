import { Toast } from '@enums/toast.enum';
import { BehaviorSubject, firstValueFrom, map, tap } from 'rxjs';
import { NgxSpinnerService } from 'ngx-spinner';
import { ActivatedRoute } from '@angular/router';
import { DataService } from '@services/data.service';
import { TranslateModule } from '@ngx-translate/core';
import { ToastService } from '@services/toast-service';
import { Component, inject, OnInit } from '@angular/core';
import { branchSettingsApi } from '@constants/api.constant';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { CommonModule } from '@angular/common';
import { ImageTransformPipe } from '@pipes/image-transform.pipe';

@Component({
  standalone: true,
  imports: [
    TranslateModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    SubmitButtonComponent,
    EbtikarSelectComponent,
    CommonModule,
    ImageTransformPipe,
  ],
  selector: 'app-company-settings',
  templateUrl: './company-settings.component.html',
})
export class CompanySettingsComponent implements OnInit {
  companyInfo: any;
  companySettingForm: FormGroup;
  croppedImage$ = new BehaviorSubject<any>('');
  vatTypeList = [
    {
      name: 'item',
      value: 1,
    },
    {
      name: 'invoice',
      value: 2,
    },
  ];

  fb = inject(FormBuilder);
  toast = inject(ToastService);
  route = inject(ActivatedRoute);
  dataService = inject(DataService);
  spinner = inject(NgxSpinnerService);

  ngOnInit(): void {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.companyInfo),
        tap((res) => {
          if (res?.IsSuccess) {
            this.companyInfo = res.Obj;
          }
        })
      )
    );
    this.initForm();
  }

  getCompanySetting(): void {
    firstValueFrom(
      this.dataService.get(`${branchSettingsApi}/GetCompanySettings`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.companyInfo = res.Obj;
          }
        })
      )
    );
  }

  initForm(): void {
    let id;
    let nat;
    let notes;
    let taxNo;
    let nameAr;
    let nameEn;
    let vatPer;
    let vatType;
    let otherId;
    let cityName;
    let streetName;
    let postalZone;
    let countryCode;
    let commercialNo;
    let bankAccountNo;
    let buildingNumber;
    let databaseNo = 0;
    let companyAddreess;
    let countrySubentity;
    let registrationName;
    let returnSaleNo = 0;
    let settingBuyNo = 0;
    let settingSaleNo = 0;
    let citySubdivisionName;
    let additionalStreetName;
    let isTaxIncluded = false;
    let certUid;
    let passwordSecret;
    let zatcaUserName;
    let zatcaUserPassword;
    let imagePath;
    let image;
    let wbPermission;
    if (this.companyInfo) {
      id = this.companyInfo?.Id;
      nat = this.companyInfo?.Nat;
      taxNo = this.companyInfo?.TaxNo;
      notes = this.companyInfo?.Notes;
      vatPer = this.companyInfo?.VatPer;
      nameAr = this.companyInfo?.NameAr;
      nameEn = this.companyInfo?.NameEn;
      vatType = this.companyInfo?.VatType;
      otherId = this.companyInfo?.OtherId;
      cityName = this.companyInfo?.CityName;
      streetName = this.companyInfo?.StreetName;
      postalZone = this.companyInfo?.PostalZone;
      databaseNo = this.companyInfo?.DatabaseNo;
      countryCode = this.companyInfo?.CountryCode;
      returnSaleNo = this.companyInfo?.ReturnSaleNo;
      commercialNo = this.companyInfo?.CommercialNo;
      settingBuyNo = this.companyInfo?.SettingBuyNo;
      bankAccountNo = this.companyInfo.BankAccountNo;
      isTaxIncluded = this.companyInfo?.IsTaxIncluded;
      settingSaleNo = this.companyInfo?.SettingSaleNo;
      buildingNumber = this.companyInfo?.BuildingNumber;
      companyAddreess = this.companyInfo?.CompanyAddreess;
      countrySubentity = this.companyInfo?.CountrySubentity;
      registrationName = this.companyInfo?.RegistrationName;
      citySubdivisionName = this.companyInfo?.CitySubdivisionName;
      additionalStreetName = this.companyInfo?.AdditionalStreetName;
      certUid = this.companyInfo?.CertUid;
      passwordSecret = this.companyInfo?.PasswordSecret;
      zatcaUserName = this.companyInfo?.ZatcaUserName;
      zatcaUserPassword = this.companyInfo?.ZatcaUserPassword;
      imagePath = this.companyInfo.ImagePath;
      image = this.companyInfo.Image;
      wbPermission = this.companyInfo.WbPermission;
      this.croppedImage$.next(this.companyInfo.Image);
    }
    this.companySettingForm = this.fb.group({
      id: [id],
      nat: [nat],
      notes: [notes],
      taxNo: [taxNo],
      nameAr: [nameAr],
      nameEn: [nameEn],
      vatPer: [vatPer],
      otherId: [otherId],
      vatType: [vatType],
      cityName: [cityName],
      streetName: [streetName],
      postalZone: [postalZone],
      databaseNo: [databaseNo],
      countryCode: [countryCode],
      commercialNo: [commercialNo],
      returnSaleNo: [returnSaleNo],
      settingBuyNo: [settingBuyNo],
      bankAccountNo: [bankAccountNo],
      settingSaleNo: [settingSaleNo],
      isTaxIncluded: [isTaxIncluded],
      buildingNumber: [buildingNumber],
      companyAddreess: [companyAddreess],
      registrationName: [registrationName],
      countrySubentity: [countrySubentity],
      citySubdivisionName: [citySubdivisionName],
      additionalStreetName: [additionalStreetName],
      certUid: [certUid],
      passwordSecret: [passwordSecret],
      zatcaUserName: [zatcaUserName],
      zatcaUserPassword: [zatcaUserPassword],
      image: [image],
      imagePath: [imagePath],
      wbPermission: [wbPermission],
    });
  }

  upload(ev: any) {
    const file: File = ev.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('Please select a valid image file');
      return;
    }
    this.convertToBase64(file);
    ev.target.value = '';
  }

  convertToBase64(file: File): void {
    const reader = new FileReader();
    reader.onload = (e: any) => {
      let imageBase64 = (e.target.result as string).split(',')[1];
      this.croppedImage$.next(imageBase64);
    };
    reader.readAsDataURL(file);
  }

  submit(): void {
    let formValue = {
      ...this.companySettingForm.value,
      image: this.croppedImage$.getValue(),
    };
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .put(`${branchSettingsApi}/UpdateCompanySettings`, formValue)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.getCompanySetting();
              this.spinner.hide();
              this.toast.show(Toast.updated, { classname: Toast.success });
            }
          })
        )
    );
  }
}
