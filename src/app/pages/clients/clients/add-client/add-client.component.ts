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
  nationalitiesApi,
} from '@constants/api.constant';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { TableModule } from 'primeng/table';
import { NgxSpinnerService } from 'ngx-spinner';

@Component({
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
    TableModule,
  ],
  selector: 'app-add-client',
  templateUrl: './add-client.component.html',
})
export class AddClientComponent implements OnInit {
  client: any;
  clientsStatues = [];
  clientInit: any;
  customClient: any[];
  clientForm: FormGroup;
  accTreeAccountsData: any[];
  salesMen: any[];
  selectedSalesMen: any[] = [];
  isClientCrmPage: boolean;

  WbPrescriptionGlasses: boolean = false;
  WbRealState: boolean = false;

  clientsApi = `${generalLookupsApi}/CustomerByTerm`;
  accountsApi = `${generalLookupsApi}/GetAccountsByTrim`;
  priceTypesList = [
    {
      name: 'without',
      value: 1,
    },
    {
      name: 'pricesAccordingToContracts',
      value: 2,
    },
  ];
  dealingStatusList = [
    {
      name: 'dealing',
      value: 1,
    },
    {
      name: 'stopDealing',
      value: 2,
    },
  ];

  paymentMethods = [
    { name: 'cash', value: 1 },
    { name: 'debt', value: 2 },
  ];

  router = inject(Router);
  fb = inject(FormBuilder);
  toast = inject(ToastService);
  route = inject(ActivatedRoute);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  loadingService = inject(LoadingService);
  spinner = inject(NgxSpinnerService);
  nationalities: any[] = [];

  ngOnInit(): void {
    this.isClientCrmPage = this.router.url.includes('clients-crm');
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.client),
        tap((res) => {
          if (res?.IsSuccess) {
            this.client = {
              ...res?.Obj?.model,
              clientBranches: res.Obj?.subclients,
              ClientSalesmen: res.Obj?.clientsalesPerson,
            };
            this.selectedSalesMen = this.client?.ClientSalesmen;
            this.setCustomClientData();
            this.setCustomAccountsData();
          }
        })
      )
    );
    this.initForm();
    this.getPageInit();
    this.getClientsStatus();
    this.getNationalities();
  }

  getClientsStatus(): void {
    firstValueFrom(
      this.dataService.get(`${generalLookupsApi}/GetClientStatues`).pipe(
        tap((res) => {
          if (res.IsSuccess) {
            this.clientsStatues = res.Obj.ClientStatues;
          }
        })
      )
    );
  }

  setCustomClientData(): void {
    if (this.client?.IsSubClient) {
      this.customClient = [
        {
          Id: this.client?.MainClientId,
          NameAr: this.client?.MainClientName,
        },
      ];
    }
  }

  setCustomAccountsData(): void {
    if (this.client?.ClientsAccountID) {
      this.accTreeAccountsData = [
        {
          Id: this.client?.ClientsAccountID,
          NameAr: this.client?.ClientsAccountName,
        },
      ];
    }
  }

  getPageInit(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService.get(`${clientsApi}/ClientInit`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.spinner.hide();
            this.clientInit = res.Obj;
            this.WbPrescriptionGlasses = this.clientInit.PrescriptionGlasses;
            this.WbRealState = this.clientInit.WbRealState;
            this.salesMen = res.Obj.Sales.forEach((el: any) => {
              el['selectAllGroup'] = 'selectAllGroup';
              el['selected'] = false;
            });
            if (!this.client) {
              this.clientForm.patchValue({
                docNo: `${this.clientInit.docNo}`,
                clientCode: `${this.clientInit.docNo}`,
              });
            }
          }
        })
      )
    );
  }

  initForm(): void {
    let id;
    let notes;
    let email;
    let docNo;
    let taxNo;
    let nameAr;
    let nameEn;
    let street;
    let website;
    let address;
    let phoneNo;
    let branchId;
    let latitude;
    let facebook;
    let whatsapp;
    let district;
    let cityName;
    let longitude;
    let priceType;
    let clientCode;
    let postalZone;
    let nationalID;
    let salesManId;
    let creditNotes;
    let governorate;
    let countryCode;
    let commercialNo;
    let salesManName;
    let mainClientId;
    let pricePolicyId;
    let privateCoding;
    let specialNumber;
    let customerGroups;
    let supplierGroups;
    let creditDays = 0;
    let buildingNumber;
    let mainClientName;
    let clientsAccount;
    let nationalityId;
    let title;

    let nationalAddress;
    let isClient = true;
    let pricePolicyName;
    let clientsAccountID;
    let isMobile = false;
    let vatClient = true;
    let countrySubentity;
    let handlingCondition;
    let excelflag = false;
    let isDefault = false;
    let batchesNumber = 0;
    let customerGroupName;
    let defaultDiscPer = 0;
    let paymentType;
    let clientsAccountName;
    let clientsAccountCode;
    let citySubdivisionName;
    let isSubClient = false;
    let additionalStreetName;
    let firstDate = new Date();
    let clientAsSupplier = false;
    let isCollectTypeByInvoice = false;
    let clientSalesmen;
    let prescriptionGlasses;
    let rSph;
    let lSph;
    let rCyl;
    let lCyl;
    let statuesId;
    let residentCount;
    if (this.client) {
      residentCount = this.client.ResidentCount;
      id = this.client.Id;
      email = this.client.Email;
      notes = this.client.Notes;
      docNo = this.client.DocNo;
      taxNo = this.client.TaxNo;
      street = this.client.Street;
      nameAr = this.client.NameAr;
      nameEn = this.client.NameEn;
      phoneNo = this.client.PhoneNo;
      address = this.client.Address;
      website = this.client.Website;
      facebook = this.client.Facebook;
      district = this.client.District;
      branchId = this.client.BranchId;
      latitude = this.client.Latitude;
      isMobile = this.client.isMobile;
      whatsapp = this.client.Whatsapp;
      isClient = this.client.IsClient;
      cityName = this.client.CityName;
      excelflag = this.client.Excelflag;
      paymentType = this.client.PaymentType;
      isDefault = this.client.IsDefault;
      vatClient = this.client.VatClient;
      longitude = this.client.Longitude;
      clientCode = this.client.ClientCode;
      creditDays = this.client.CreditDays;
      postalZone = this.client.PostalZone;
      nationalID = this.client.NationalID;
      governorate = this.client.Governorate;
      creditNotes = this.client.CreditNotes;
      countryCode = this.client.CountryCode;
      isSubClient = this.client.IsSubClient;
      commercialNo = this.client.CommercialNo;
      salesManName = this.client.SalesManName;
      batchesNumber = this.client.BatchesNumber;
      privateCoding = this.client.privateCoding;
      priceType = this.client.priceType || null;
      specialNumber = this.client.SpecialNumber;
      salesManId = this.client.SalesManId || null;
      buildingNumber = this.client.BuildingNumber;
      firstDate = new Date(this.client.FirstDate);
      defaultDiscPer = this.client.DefaultDiscPer;
      clientsAccount = this.client?.ClientsAccount;
      mainClientName = this.client?.MainClientName;
      nationalAddress = this.client.NationalAddress;
      pricePolicyName = this.client.PricePolicyName;
      clientAsSupplier = this.client.ClientAsSupplier;
      countrySubentity = this.client.CountrySubentity;
      mainClientId = this.client?.MainClientId || null;
      pricePolicyId = this.client.PricePolicyId || null;
      customerGroupName = this.client.CustomerGroupName;
      supplierGroups = this.client.SupplierGroups || null;
      customerGroups = this.client.CustomerGroups || null;
      clientsAccountCode = this.client?.ClientsAccountCode;
      clientsAccountName = this.client?.ClientsAccountName;
      citySubdivisionName = this.client.CitySubdivisionName;
      additionalStreetName = this.client.AdditionalStreetName;
      clientsAccountID = this.client?.ClientsAccountID || null;
      handlingCondition = this.client.handlingCondition || null;
      isCollectTypeByInvoice = this.client.IsCollectTypeByInvoice;
      prescriptionGlasses = this.client.PrescriptionGlasses;
      nationalityId = this.client.NationalityId;
      title = this.client.Title;
      rSph = this.client.RSph;
      lSph = this.client.LSph;
      rCyl = this.client.RCyl;
      lCyl = this.client.LCyl;
      clientSalesmen = this.client.ClientSalesmen?.map(
        (el: any) => el.SalesManId
      );

      statuesId = this.client.StatuesId;
    }
    this.clientForm = this.fb.group({
      residentCount: [residentCount],
      id: [id],
      docNo: [docNo],
      email: [email],
      notes: [notes],
      taxNo: [taxNo],
      street: [street],
      nameEn: [nameEn],
      phoneNo: [phoneNo],
      address: [address],
      website: [website],
      district: [district],
      latitude: [latitude],
      branchId: [branchId],
      whatsapp: [whatsapp],
      isMobile: [isMobile],
      isClient: [isClient],
      facebook: [facebook],
      cityName: [cityName],
      vatClient: [vatClient],
      isDefault: [isDefault],
      priceType: [priceType],
      excelflag: [excelflag],
      firstDate: [firstDate],
      longitude: [longitude],
      clientCode: [clientCode],
      creditDays: [creditDays],
      nationalID: [nationalID],
      postalZone: [postalZone],
      salesManId: [salesManId],
      creditNotes: [creditNotes],
      governorate: [governorate],
      countryCode: [countryCode],
      isSubClient: [isSubClient],
      commercialNo: [commercialNo],
      mainClientId: [mainClientId],
      salesManName: [salesManName],
      privateCoding: [privateCoding],
      batchesNumber: [batchesNumber],
      pricePolicyId: [pricePolicyId],
      specialNumber: [specialNumber],
      defaultDiscPer: [defaultDiscPer],
      paymentType: [paymentType],
      mainClientName: [mainClientName],
      supplierGroups: [supplierGroups],
      clientsAccount: [clientsAccount],
      buildingNumber: [buildingNumber],
      pricePolicyName: [pricePolicyName],
      nationalAddress: [nationalAddress],
      countrySubentity: [countrySubentity],
      clientsAccountID: [clientsAccountID],
      clientAsSupplier: [clientAsSupplier],
      customerGroupName: [customerGroupName],
      handlingCondition: [handlingCondition],
      clientsAccountName: [clientsAccountName],
      clientsAccountCode: [clientsAccountCode],
      citySubdivisionName: [citySubdivisionName],
      additionalStreetName: [additionalStreetName],
      nameAr: [nameAr],
      nationalityId: [nationalityId || null],
      title: [title || null],
      isCollectTypeByInvoice: [isCollectTypeByInvoice],
      customerGroups: [customerGroups, [Validators.required]],
      clientBranches: this.fb.array([]),
      clientSalesmen: [clientSalesmen],
      prescriptionGlasses: [prescriptionGlasses],
      rSph: [rSph],
      lSph: [lSph],
      rCyl: [rCyl],
      lCyl: [lCyl],
      statuesId: [statuesId],
      clientNotes: this.fb.array([]),
    });

    if (this.client?.clientBranches?.length) {
      this.client.clientBranches.forEach((obj: any) => {
        this.addBranch({ BranchName: obj.NameAr });
      });
    }
    if (this.client?.ClientNotes?.length) {
      this.client.ClientNotes.forEach((obj: any) => {
        this.addClientNote(obj);
      });
    }
  }

  selectPricePolicy(ev: any): void {
    this.clientForm.patchValue({
      pricePolicyName: ev?.PricePolicyName || null,
    });
  }

  selectClientGroup(ev: any): void {
    this.clientForm.patchValue({
      customerGroupName: ev?.NameAr || null,
    });
  }

  selectSalesPerson(ev: any): void {
    this.clientForm.patchValue({
      salesManName: ev?.NameAr || null,
    });
  }

  addedSalesPersons(ev: any): void {
    this.selectedSalesMen.push({ SalesManId: ev.Id });
  }

  removedSalesPersons(ev: any): void {
    let index = this.selectedSalesMen.findIndex(
      (el) => el.SalesManId === ev?.Id
    );
    this.selectedSalesMen.splice(index, 1);
  }

  changeClient(ev: any): void {
    this.clientForm.patchValue({
      mainClientName: ev?.NameAr || null,
    });
  }

  changeSubClient(ev: any): void {
    if (!ev.target.checked) {
      this.clientForm.patchValue({
        mainClientId: null,
        mainClientName: null,
      });
    }
  }

  selectAccount(ev: any): void {
    this.clientForm.patchValue({
      clientsAccount: ev?.Guid || null,
      clientsAccountName: ev?.NameAr || null,
      clientsAccountCode: ev?.AccCode || null,
    });
  }

  get clientBranchesArray(): FormArray {
    return this.clientForm.get('clientBranches')! as FormArray;
  }
  get clientNotesArray(): FormArray {
    return this.clientForm.get('clientNotes')! as FormArray;
  }

  newBranch(value?: any): FormGroup {
    let branchName = `${this.clientForm.get('nameAr')!.value} - `;
    if (value) {
      branchName = value?.BranchName;
    }
    return this.fb.group({
      branchName: [branchName],
    });
  }

  addBranch(value?: any): void {
    if (value) {
      this.clientBranchesArray.push(this.newBranch(value));
      return;
    }
    this.clientBranchesArray.push(this.newBranch());
  }

  removeBranch(index: number): void {
    this.clientBranchesArray.removeAt(index);
  }

  newClientNote(value?: any): FormGroup {
    let id;
    let nameAr;
    let nameEn;
    let branchId;
    let clientId;
    let notes;
    if (value) {
      id = value?.Id;
      nameAr = value?.NameAr;
      nameEn = value?.NameEn;
      branchId = value?.BranchId;
      notes = value?.Notes;
      clientId = value?.ClientId;
    }
    return this.fb.group({
      id: [id],
      nameAr: [nameAr],
      nameEn: [nameEn],
      branchId: [branchId],
      notes: [notes],
      clientId: [clientId],
    });
  }

  addClientNote(value?: any): void {
    if (value) {
      this.clientNotesArray.push(this.newClientNote(value));
      return;
    }
    this.clientNotesArray.push(this.newClientNote());
  }

  removeClientNote(index: number): void {
    this.clientNotesArray.removeAt(index);
  }

  changPrescriptionGlasses(ev: any): void {
    this.clientForm.patchValue({
      rSph: null,
      lSph: null,
      rCyl: null,
      lCyl: null,
    });
  }

  addClientAsSupplier(ev: any) {
    if (ev.target.checked) {
      this.helpers.setFormControlValidator(this.clientForm, 'supplierGroups');
      return;
    }
    this.clientForm
      .get('supplierGroups')!
      .removeValidators(Validators.required);
    this.clientForm.get('supplierGroups')!.updateValueAndValidity();
  }

  submit(): void {
    this.loadingService.start();
    let formValue = {
      ...this.clientForm.value,
      phoneNo: this.clientForm.value.phoneNo?.e164Number,
      firstDate: this.helpers.formatDate(this.clientForm.value.firstDate),
    };

    if (formValue?.clientBranches?.length) {
      formValue.clientBranches = formValue.clientBranches.map(
        (branch: any) => branch.branchName
      );
    }

    if (formValue?.clientSalesmen?.length) {
      formValue.clientSalesmen = this.selectedSalesMen?.map((obj: any) => {
        return {
          id: obj?.Id,
          clientId: obj?.ClientId,
          salesManId: obj?.SalesManId,
        };
      });
    }

    this.helpers.cleanNullValues(formValue);

    if (this.client) {
      firstValueFrom(
        this.dataService.put(`${clientsApi}/UpdateClient`, formValue).pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.toast.show(Toast.updated, { classname: Toast.success });
              this.router.navigateByUrl(
                this.isClientCrmPage ? '/clients-crm' : '/clients'
              );
            }
          })
        )
      );
      return;
    }

    firstValueFrom(
      this.dataService.post(`${clientsApi}/CreateClient`, formValue).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.loadingService.stop();
            this.toast.show(Toast.added, { classname: Toast.success });
            this.router.navigateByUrl(
              this.isClientCrmPage ? '/clients-crm' : '/clients'
            );
          }
        })
      )
    );
  }
  getNationalities(): void {
    firstValueFrom(
      this.dataService.get(`${nationalitiesApi}/GetNationalityService`).pipe(
        tap((res) => {
          console.log('Raw Nationality Response => ', res);

          if (res?.Obj?.nationality && Array.isArray(res.Obj.nationality)) {
            this.nationalities = res.Obj.nationality.map((item: any) => ({
              nationalityId: item.Id,
              label: item.NameAr,
            }));
          } else {
            this.nationalities = [];
          }

          console.log('Mapped Nationalities => ', this.nationalities);
        })
      )
    );
  }
}
