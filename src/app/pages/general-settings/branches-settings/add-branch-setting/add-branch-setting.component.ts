import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { branchSettingsApi } from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { NgbNavModule } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { ToastService } from '@services/toast-service';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { NgxSpinnerService } from 'ngx-spinner';
import { BehaviorSubject, firstValueFrom, map, tap } from 'rxjs';

@Component({
  selector: 'app-add-branch-setting',
  templateUrl: './add-branch-setting.component.html',
  standalone: true,
  imports: [
    TranslateModule,
    RouterModule,
    CommonModule,
    InlineSVGModule,
    NgbNavModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    SubmitButtonComponent,
  ],
})
export class AddBranchSettingComponent implements OnInit {
  branchSetting: any;
  branchSettingForm: FormGroup;
  selectedThemList: any[] = [];
  themList: any[] = [
    { id: 1, name: 'A4', selectAllGroup: 'selectAllGroup', selected: false },
    { id: 2, name: 'حراري', selectAllGroup: 'selectAllGroup', selected: false },
    {
      id: 3,
      name: 'نموذج قرطبه ',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      id: 4,
      name: '  نموذج ايبسون',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      id: 5,
      name: 'نموذج 1',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      id: 6,
      name: 'نموذج 2',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      id: 7,
      name: ' نموذج المهنا - نقطي',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    { id: 8, name: 'جازان', selectAllGroup: 'selectAllGroup', selected: false },
    {
      id: 9,
      name: 'سفن إيلفن',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      id: 10,
      name: ' نموذج المهنا - سلى',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      id: 11,
      name: ' نموذج مسار - الهدى',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      id: 12,
      name: ' نموذج كاشير مصغر',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      id: 13,
      name: ' نموذج Gold ',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      id: 14,
      name: ' نموذج Afkar ',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      id: 15,
      name: 'نموذج وعد',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      id: 16,
      name: 'النموذج الافتراضي',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      id: 17,
      name: ' نموذج Seha ',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      id: 18,
      name: ' نموذج ابداع ',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      id: 19,
      name: 'نموذج الخطوات التسعه',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      id: 20,
      name: 'نموذج  جوده الانتعاش',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      id: 21,
      name: 'نموذج  شريان جده ',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      id: 22,
      name: 'نموذج المذاق الخرافي  ',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      id: 23,
      name: 'نموذج المحمادي  ',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      id: 24,
      name: 'نموذج محامي  ',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      id: 25,
      name: 'kanan نموذج',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      id: 26,
      name: 'المشغل',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      id: 27,
      name: 'كيان كود',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      id: 28,
      name: 'نموذج هندسة الابتكارات',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      id: 29,
      name: ' 2 نموذج هندسة الابتكارات',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      id: 30,
      name: '  نموذج رزانة للمحاماة',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      id: 31,
      name: 'كيان ستون',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      id: 32,
      name: 'مذاق الخرافي 2',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      id: 33,
      name: 'نموذج مطاعم صغير  عميل',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      id: 34,
      name: 'نموذج عارف ذهب 2',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      id: 35,
      name: 'نموذج دار القصر',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      id: 36,
      name: 'نموذج كاشير مصغر الافتراضي',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      id: 37,
      name: 'نموذج جود البناء',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      id: 38,
      name: 'كي ستون',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      id: 39,
      name: 'نموذج إفتراضى 2',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      id: 40,
      name: 'نموذج  استرايك strike',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      id: 41,
      name: 'Ablag',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      id: 42,
      name: 'WatadNakel',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      id: 43,
      name: 'zawayaAlGawda',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      id: 44,
      name: 'DeraaAman',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
    {
      id: 45,
      name: 'Bunna',
      selectAllGroup: 'selectAllGroup',
      selected: false,
    },
  ];

  router = inject(Router);
  fb = inject(FormBuilder);
  route = inject(ActivatedRoute);
  dataService = inject(DataService);
  spinner = inject(NgxSpinnerService);
  loadingService = inject(LoadingService);
  toast = inject(ToastService);
  helpers = inject(HelpersService);

  ngOnInit(): void {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.branchSetting),
        tap((res) => {
          if (res?.IsSuccess) {
            this.branchSetting = res.Obj;
          }
        })
      )
    );
    this.initForm();
  }

  initForm(): void {
    let averageCostInSpendStorage;
    let spendStoreCreateGl;
    let contousInventory;
    let wbTransport;
    let priceIncludeVat;
    let separateUnit;
    let id;
    let nameAr;
    let nameEn;
    let phoneNo;
    let commercialNo;
    let taxNo;
    let roomNo;
    let postalZone;
    let postalBox;
    let nationalAddress;
    let address;
    let registrationName;
    let streetName;
    let additionalStreetName;
    let buildingNumber;
    let plotIdentification;
    let cityName;
    let countrySubentity;
    let citySubdivisionName;
    let branchLogo;
    let branchSignature;
    let pricePolicyId;
    let pricePolicyName;
    let saleByMinus;
    let wbAverageCost;
    let printInvAuto;
    let extractWithProject;
    let roundToTwoNumbers;
    let zakatAuthority;
    let autoSendToZatca;
    let wbPos;
    let wbCcenter;
    let approveInvoice;
    let showSubmitConfirm;
    let itemGroupWithBranches;
    let workWithRestaurants;
    let workWithScaleEntry;
    let workWithCoupons;
    let transferWithPrice;
    let isMustOpenShift;
    let sellingWithPricePolicy;
    let invoiceThem;
    let invoiceThemList;
    let integrateWithRsd;
    let isGold;
    let itemWithSmallUnit;
    let changeCompanyToFoundation;
    let cycleApprovalStoreTransferSel;
    let showGridReport;
    let prescriptionGlasses;
    let roundInBuy;
    let possibleEditSaleInvoice;
    let accTreeForClient;
    let accTreeForSupplier;
    let wbLaundary;
    let WbRealState;
    let WbScreenSettings;
    let WbClassification;
    let WbAddSaleOfferInInvoice;
    let WbAddSaleOrderInInvoice;

    if (this.branchSetting) {
      possibleEditSaleInvoice = this.branchSetting.PossibleEditSaleInvoice;
      accTreeForClient = this.branchSetting.AccTreeForClient;
      accTreeForSupplier = this.branchSetting.AccTreeForSupplier;
      wbLaundary = this.branchSetting.WbLaundary;
      WbRealState = this.branchSetting.WbRealState;

      WbScreenSettings = this.branchSetting.WbScreenSettings;
      WbClassification = this.branchSetting.WbClassification;
      WbAddSaleOfferInInvoice = this.branchSetting.WbAddSaleOfferInInvoice;
      WbAddSaleOrderInInvoice = this.branchSetting.WbAddSaleOrderInInvoice;

      averageCostInSpendStorage = this.branchSetting.AverageCostInSpendStorage;
      spendStoreCreateGl = this.branchSetting.SpendStoreCreateGl;
      contousInventory = this.branchSetting.ContousInventory;
      wbTransport = this.branchSetting.WbTransport;
      priceIncludeVat = this.branchSetting.PriceIncludeVat;
      roundInBuy = this.branchSetting.RoundInBuy;
      separateUnit = this.branchSetting.SeparateUnit;
      showGridReport = this.branchSetting.ShowGridReport;
      prescriptionGlasses = this.branchSetting.PrescriptionGlasses;
      id = this.branchSetting.Id;
      nameAr = this.branchSetting.NameAr;
      nameEn = this.branchSetting.NameEn;
      phoneNo = this.branchSetting.PhoneNo;
      commercialNo = this.branchSetting.CommercialNo;
      taxNo = this.branchSetting.TaxNo;
      roomNo = this.branchSetting.RoomNo;
      postalZone = this.branchSetting.PostalZone;
      postalBox = this.branchSetting.PostalBox;
      nationalAddress = this.branchSetting.NationalAddress;
      address = this.branchSetting.Address;
      registrationName = this.branchSetting.RegistrationName;
      streetName = this.branchSetting.StreetName;
      additionalStreetName = this.branchSetting.AdditionalStreetName;
      buildingNumber = this.branchSetting.BuildingNumber;
      plotIdentification = this.branchSetting.PlotIdentification;
      cityName = this.branchSetting.CityName;
      countrySubentity = this.branchSetting.CountrySubentity;
      citySubdivisionName = this.branchSetting.CitySubdivisionName;
      branchLogo = this.branchSetting.BranchLogo;
      branchSignature = this.branchSetting.BranchSignature;
      pricePolicyId = this.branchSetting.PricePolicyId || null;
      pricePolicyName = this.branchSetting.PricePolicyName;
      saleByMinus = this.branchSetting.SaleByMinus;
      wbAverageCost = this.branchSetting.WBAverageCost;
      printInvAuto = this.branchSetting.PrintInvAuto;
      extractWithProject = this.branchSetting.ExtractWithProject;
      roundToTwoNumbers = this.branchSetting.RoundToTwoNumbers;
      zakatAuthority = this.branchSetting.ZakatAuthority;
      autoSendToZatca = this.branchSetting.AutoSendToZatca;
      wbPos = this.branchSetting.WbPos;
      wbCcenter = this.branchSetting.WbCcenter;
      approveInvoice = this.branchSetting.ApproveInvoice;
      showSubmitConfirm = this.branchSetting.ShowSubmitConfirm;
      itemGroupWithBranches = this.branchSetting.ItemGroupWithBranches;
      workWithRestaurants = this.branchSetting.WorkWithRestaurants;
      workWithScaleEntry = this.branchSetting.WorkWithScaleEntry;
      workWithCoupons = this.branchSetting.WorkWithCoupons;
      transferWithPrice = this.branchSetting.TransferWithPrice;
      isMustOpenShift = this.branchSetting.IsMustOpenShift;
      sellingWithPricePolicy = this.branchSetting.SellingWithPricePolicy;
      invoiceThem = this.branchSetting.InvoiceThem;
      itemWithSmallUnit = this.branchSetting.ItemWithSmallUnit;
      integrateWithRsd = this.branchSetting.IntegrateWithRsd;
      changeCompanyToFoundation = this.branchSetting.ChangeCompanyToFoundation;
      isGold = this.branchSetting.IsGold;
      cycleApprovalStoreTransferSel =
        this.branchSetting.CycleApprovalStoreTransferSel;
      invoiceThemList = this.branchSetting?.InvoiceThemList?.map(
        (obj: any) => obj.InvoiceThem
      );
      this.selectedThemList = this.branchSetting?.InvoiceThemList?.map(
        (obj: any) => {
          return {
            id: obj.Id,
            invoiceThem: obj.InvoiceThem,
            nameAr: obj.NameAr,
          };
        }
      );
    }
    this.branchSettingForm = this.fb.group({
      possibleEditSaleInvoice: [possibleEditSaleInvoice],
      accTreeForClient: [accTreeForClient],
      accTreeForSupplier: [accTreeForSupplier],
      wbLaundary: [wbLaundary],
      WbRealState: [WbRealState],

      WbScreenSettings: [WbScreenSettings],
      WbClassification: [WbClassification],
      WbAddSaleOfferInInvoice: [WbAddSaleOfferInInvoice],
      WbAddSaleOrderInInvoice: [WbAddSaleOrderInInvoice],

      averageCostInSpendStorage: [averageCostInSpendStorage],
      spendStoreCreateGl: [spendStoreCreateGl],
      contousInventory: [contousInventory],
      wbTransport: [wbTransport],
      priceIncludeVat: [priceIncludeVat],
      roundInBuy: [roundInBuy],
      separateUnit: [separateUnit],
      showGridReport: [showGridReport],
      prescriptionGlasses: [prescriptionGlasses],
      invoiceThemList: [invoiceThemList],
      id: [id],
      nameAr: [nameAr],
      nameEn: [nameEn],
      branchLogo: [branchLogo],
      branchSignature: [branchSignature],
      phoneNo: [phoneNo],
      commercialNo: [commercialNo],
      roundToTwoNumbers: [roundToTwoNumbers],
      taxNo: [taxNo],
      roomNo: [roomNo],
      postalZone: [postalZone],
      postalBox: [postalBox],
      nationalAddress: [nationalAddress],
      address: [address],
      registrationName: [registrationName],
      streetName: [streetName],
      additionalStreetName: [additionalStreetName],
      buildingNumber: [buildingNumber],
      plotIdentification: [plotIdentification],
      cityName: [cityName],
      countrySubentity: [countrySubentity],
      citySubdivisionName: [citySubdivisionName],
      invoiceThem: [invoiceThem],
      transferWithPrice: [transferWithPrice],
      zakatAuthority: [zakatAuthority],
      isMustOpenShift: [isMustOpenShift],
      sellingWithPricePolicy: [sellingWithPricePolicy],
      pricePolicyId: [pricePolicyId],
      pricePolicyName: [pricePolicyName],
      saleByMinus: [saleByMinus],
      wbAverageCost: [wbAverageCost],
      printInvAuto: [printInvAuto],
      extractWithProject: [extractWithProject],
      autoSendToZatca: [autoSendToZatca],
      wbPos: [wbPos],
      wbCcenter: [wbCcenter],
      approveInvoice: [approveInvoice],
      showSubmitConfirm: [showSubmitConfirm],
      itemGroupWithBranches: [itemGroupWithBranches],
      workWithRestaurants: [workWithRestaurants],
      workWithScaleEntry: [workWithScaleEntry],
      workWithCoupons: [workWithCoupons],
      integrateWithRsd: [integrateWithRsd],
      isGold: [isGold],
      itemWithSmallUnit: [itemWithSmallUnit],
      changeCompanyToFoundation: [changeCompanyToFoundation],
      cycleApprovalStoreTransferSel: [cycleApprovalStoreTransferSel],
    });
  }

  addThemeList(ev: any): void {
    this.selectedThemList = [
      ...this.selectedThemList,
      { nameAr: ev.name, invoiceThem: ev.id },
    ];
  }

  removeThemeList(ev: any): void {
    let index = this.selectedThemList.findIndex(
      (el) => el.invoiceThem === ev.id
    );
    this.selectedThemList.splice(index, 1);
    this.selectedThemList = [...this.selectedThemList];
  }

  submit(): void {
    let formValue = {
      ...this.branchSettingForm.value,
      phoneNo: this.branchSettingForm.value.phoneNo?.e164Number,
      invoiceThemList: this.selectedThemList,
    };
    this.helpers.cleanNullValues(formValue);
    this.spinner.show();
    if (this.branchSetting) {
      firstValueFrom(
        this.dataService
          .put(`${branchSettingsApi}/UpdateBranchSettings`, formValue)
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.spinner.hide();
                this.router.navigateByUrl('/branches-settings');
                this.toast.show(Toast.updated, { classname: Toast.success });
                let userProfile =
                  this.helpers.getItemFromLocalStorage('USER_PROFILE');
                let branchSettings = userProfile?.BranchSettings;

                if (formValue.id === branchSettings?.BranchId) {
                  this.helpers.setItemToLocalStorage('USER_PROFILE', {
                    ...userProfile,
                    BranchSettings: {
                      ...branchSettings,
                      ShowGridReport: formValue?.showGridReport,
                    },
                  });
                }
              }
            })
          )
      );
      return;
    }
    firstValueFrom(
      this.dataService
        .post(`${branchSettingsApi}/CreateBranchSettings`, formValue)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.spinner.hide();
              this.router.navigateByUrl('/branches-settings');
              this.toast.show(Toast.added, { classname: Toast.success });
            }
          })
        )
    );
  }
}
