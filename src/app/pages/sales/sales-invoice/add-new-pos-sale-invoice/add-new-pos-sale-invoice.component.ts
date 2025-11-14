import {
  tap,
  finalize,
  throwError,
  catchError,
  Observable,
  debounceTime,
  Subscription,
  firstValueFrom,
  distinctUntilChanged,
} from 'rxjs';
import {
  FormArray,
  FormGroup,
  Validators,
  FormControl,
  FormBuilder,
  ReactiveFormsModule,
} from '@angular/forms';
import {
  SlickCarouselModule,
  SlickCarouselComponent,
} from 'ngx-slick-carousel';
import {
  NgbModal,
  NgbNavModule,
  NgbOffcanvas,
  NgbPaginationModule,
} from '@ng-bootstrap/ng-bootstrap';
import { Toast } from '@enums/toast.enum';
import { ButtonModule } from 'primeng/button';
import { CommonModule } from '@angular/common';
import { NgxSpinnerService } from 'ngx-spinner';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { apiUrl, generalLookupsApi, tablesApi } from '@constants/api.constant';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { inject, signal, OnInit, Component, ViewChild } from '@angular/core';
import { POS_IMAGE, trackBy, USER_PROFILE } from '@constants/general.constant';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { ShiftDataComponent } from '../../../basic-data/shifts/shift-data/shift-data.component';
import { RestrictionsDetailsComponent } from '../restrictions-details/restrictions-details.component';
import { NotesClassificationsDrawerComponent } from '../notes-classifications-drawer/notes-classifications-drawer.component';
import { AddClientShortcutComponent } from 'src/app/pages/clients/clients/add-client-shortcut/add-client-shortcut.component';
import { IbsonReportService } from '@services/ibson-report.service';
import { ImageTransformPipe } from '@pipes/image-transform.pipe';

@Component({
  standalone: true,
  imports: [
    CommonModule,
    ButtonModule,
    NgbNavModule,
    RouterModule,
    TranslateModule,
    InlineSVGModule,
    ReactiveFormsModule,
    SlickCarouselModule,
    NgbPaginationModule,
    EbtikarInputComponent,
    SubmitButtonComponent,
    EbtikarSelectComponent,
    ImageTransformPipe,
  ],
  selector: 'app-add-new-pos-sale-invoice',
  templateUrl: './add-new-pos-sale-invoice.component.html',
})
export class AddNewPosSaleInvoiceComponent implements OnInit {
  @ViewChild('slickModal') slickCarousel!: SlickCarouselComponent;
  pageNo = 1;
  shiftData: any;
  activeGroup = 1;
  slidesToShow = 0;
  branchThem = 0;
  saleInvoice: any;
  groupItems: any[];
  trackBy = trackBy;
  groups: any[] = [];
  discountField: any;
  cashOrVisa: number;
  posSaleInvoice: any;
  payMethodNumber = 1;
  itemsAndGroups: any;
  roundToTwoNums: any;
  currentSlidePage = 1;
  posImage = POS_IMAGE;
  isPrevDisabled = true;
  isNextDisabled = false;
  invoiceInitObj: any = {};
  salesPersons: any[] = [];
  customClient: any[] = [];
  subs: Subscription[] = [];
  filteredItems: any[] = [];
  filteredGroups: any[] = [];
  userProfile = USER_PROFILE;
  posSaleInvoiceForm: FormGroup;
  showSideDetails = signal(false);
  workWithRestaurants: boolean = false;
  itemsSearchControl = new FormControl();
  groupsSearchControl = new FormControl();
  clientsApi = `${generalLookupsApi}/CustomerByTerm`;
  driversApi = `${generalLookupsApi}/GetDrivers`;
  _clientId = 0;

  router = inject(Router);
  modal = inject(NgbModal);
  fb = inject(FormBuilder);
  toast = inject(ToastService);
  route = inject(ActivatedRoute);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  spinner = inject(NgxSpinnerService);
  translate = inject(TranslateService);
  loadingService = inject(LoadingService);
  offcanvasService = inject(NgbOffcanvas);
  ibsonReportService = inject(IbsonReportService);

  slideConfig: any = {
    slidesToShow: 5,
    slidesToScroll: 5,
    arrows: false,
    swipe: true,
    infinite: false,
    rtl: this.translate.currentLang == 'ar' ? true : false,
    responsive: [
      {
        breakpoint: 1200,
        settings: {
          slidesToShow: 4,
          slidesToScroll: 4,
        },
      },
      {
        breakpoint: 768,
        settings: {
          slidesToShow: 3,
          slidesToScroll: 3,
        },
      },
      {
        breakpoint: 480,
        settings: {
          slidesToShow: 2,
          slidesToScroll: 2,
        },
      },
    ],
  };
  tableId: any = 0;
  tableName: any = '';
  showWeightCol = false;
  appliedDiscount = '';
  ngOnInit(): void {
    this.workWithRestaurants =
      this.helpers.getItemFromLocalStorage(
        USER_PROFILE
      )?.BranchSettings?.WorkWithRestaurants;
    this.showWeightCol =
      this.helpers.getItemFromLocalStorage(
        USER_PROFILE
      )?.BranchSettings?.ShowWeightColumnSales;
    this.showSideDetails.set(!this.workWithRestaurants);
    this.getSalesPersons();
    this.getTables();
    this.route.paramMap.subscribe((params) => {
      this.tableId = params.get('tableId');
      if (this.tableId != 0) {
      }
    });
    firstValueFrom(
      this.route.data.pipe(
        tap(async (res) => {
          if (res?.saleInvoice?.IsSuccess) {
            this.saleInvoice = res?.saleInvoice?.Obj;
            this.customClient = [
              {
                Id: this.saleInvoice.inv?.ClientId,
                NameAr: this.saleInvoice.inv?.ClientName,
              },
            ];
          }
          if (res?.salesInvoiceInit && res?.salesInvoiceInit?.IsSuccess) {
            this.initForm();
            this.handleInvoiceInitialization(res?.salesInvoiceInit);
          }
        })
      )
    );
    this.subs.push(
      this.translate.onLangChange.subscribe(async (res) => {
        this.updateButtonStates();
      })
    );
    this.subs.push(
      this.groupsSearchControl.valueChanges
        .pipe(
          distinctUntilChanged(),
          debounceTime(500),
          tap((_) => {
            this.filterGroups();
          })
        )
        .subscribe()
    );
    this.subs.push(
      this.itemsSearchControl.valueChanges
        .pipe(
          distinctUntilChanged(),
          debounceTime(500),
          tap((_) => {
            this.filterItems();
          })
        )
        .subscribe()
    );
    // مراقبة تغييرات PosType لتحديث Validations
    this.posSaleInvoiceForm.get('posType')?.valueChanges.subscribe((value) => {
      this.updateFormValidations(value);
    });
  }
  tables: any[] = [];
  getTables() {
    this.spinner.show();
    firstValueFrom(
      this.dataService.get(`${tablesApi}/GetTablesBySections`).pipe(
        tap(async (res) => {
          if (res.IsSuccess) {
            this.tables = res.Obj.sectionsWithTables.flatMap((section: any) =>
              section.tables.map((table: any) => ({
                Id: table.id,
                NameAr: `${section.name} - ${table.name}`,
              }))
            );
            if (this.tableId != 0 && this.tables) {
              this.tableName = this.tables.filter(
                (r) => r.Id == this.tableId
              )[0]?.NameAr;
            }
            this.loadingService.stop();
          }
        })
      )
    );
  }

  getNumberOfItemsPerSlide() {
    const width = window.innerWidth;
    const responsiveSettings = this.slideConfig.responsive;
    this.slidesToShow = this.slideConfig.slidesToShow;
    for (let setting of responsiveSettings) {
      if (width < setting.breakpoint) {
        this.slidesToShow = setting.settings.slidesToShow;
      }
    }
    this.slideConfig.slidesToShow = this.slidesToShow;
    this.slideConfig.slidesToScroll = this.slidesToShow;
  }

  filterGroups(): void {
    const searchTerm = this.groupsSearchControl.value?.toLowerCase();
    this.filteredGroups = this.groups.filter((group) => {
      const matchesArabic = group.NameAr?.includes(searchTerm);
      const matchesEnglish = group.NameEn?.toLowerCase().includes(searchTerm);
      return matchesArabic || matchesEnglish;
    });
    this.activeGroup = searchTerm ? 0 : 1;
    this.currentSlidePage = 1;
    this.updateButtonStates();
  }

  filterItems(): void {
    this.pageNo = 1;

    const searchTerm = this.itemsSearchControl?.value?.toLowerCase();
    this.filteredItems = searchTerm
      ? this.groupItems?.filter(
          (item) =>
            item.NameAr?.includes(searchTerm) ||
            item.NameEn?.toLowerCase().includes(searchTerm)
        )
      : this.groupItems;
    if (!this.filteredItems?.length) {
      this.spinner.show();
      firstValueFrom(
        this.dataService
          .get(`${generalLookupsApi}/GetAllItemsByAnyForPos?term=${searchTerm}`)
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.spinner.hide();
                this.filteredItems = res.Obj;
              }
            })
          )
      );
    }
  }
  updateTableInput = false;
  updateTable() {
    this.updateTableInput = true;
  }
  saveUpdateTable() {
    this.spinner.show();
    let dto = {
      tableId: this.posSaleInvoiceForm.get('updatedTableId')?.value,
      invoiceId: this.saleInvoice?.inv?.Id,
    };
    firstValueFrom(
      this.dataService
        .put(`${apiUrl}/XtraAndPOS_Tables/TransferTableInInvoice`, dto)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.toast.show(Toast.updated, { classname: Toast.success });
              if (this.workWithRestaurants) {
                this.router.navigateByUrl('/restaurant/dashboard');
              } else {
                this.router.navigateByUrl('/pos');
              }
            }
          })
        )
    );
  }
  salesInvoiceInit(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService.get(`${generalLookupsApi}/SalesInvoiceInit?Trx=1`).pipe(
        tap(async (res) => {
          if (res?.IsSuccess) {
            this.spinner.hide();
            this.handleInvoiceInitialization(res);
          }
        })
      )
    );
  }

  handleInvoiceInitialization(res: any): void {
    this.invoiceInitObj = res.Obj;
    this.posSaleInvoiceForm.patchValue({
      workByPriceWithVat: res.Obj?.PriceIncludeVat,
    });
    this.roundToTwoNums = this.invoiceInitObj.roundedToTwoNo;
    if (!this.saleInvoice) {
      this.customClient = [this.invoiceInitObj.DefaultClient];
      this.getItemsAndGroups(this.invoiceInitObj.DefaultClient?.Id);
      this._clientId = this.invoiceInitObj.DefaultClient.Id;
      this.posSaleInvoiceForm.patchValue({
        clientId: this.invoiceInitObj.DefaultClient?.Id,
        storeId: this.invoiceInitObj?.empStore || 1,
        paymentType: this.helpers.getItemFromLocalStorage(this.userProfile)
          .PaymentType
          ? this.helpers.getItemFromLocalStorage(this.userProfile).PaymentType
          : this.invoiceInitObj.isSalesPerson && !this.invoiceInitObj.isCashier
          ? 2
          : 1,
      });
      this.payMethodNumber = this.posSaleInvoiceForm.get('paymentType')!.value;
    } else {
      this.getItemsAndGroups(0);
    }
    if (this.invoiceInitObj?.DefaultClient?.DefaultDiscPer) {
      this.posSaleInvoiceForm.patchValue({
        totalDiscRate: this.invoiceInitObj.DefaultClient.DefaultDiscPer,
      });
      this.applyDiscount('discountPercent');
    }
  }

  openClientShortCut(): void {
    const modalRef = this.modal.open(AddClientShortcutComponent, {
      scrollable: true,
    });
    modalRef.result.then((res) => {
      if (res) {
        this.salesInvoiceInit();
      }
    });
  }

  getSalesPersons(): void {
    firstValueFrom(
      this.dataService.get(`${generalLookupsApi}/GetSalesPersons`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.salesPersons = res.Obj;
          }
        })
      )
    );
  }
  initForm(): void {
    let clientId;
    let paymentType = 1;
    let driverId;
    // let docDate = new Date();
    let notes;
    let bankId;
    let isPendingPayment = false;
    let treasuryId;
    let exchangePrice = 1;
    let clientType;
    let docType;
    let storeId;
    let isMobile = false;
    let visaTrxType;
    let visaTrxNo;
    let totalDisc = 0;
    let cash = 0;
    let visa = 0;
    let debt = 0;
    let updatedTableId = 0;
    let salesManId;
    let totalInvoiceVatAmount = 0;
    let totalInvoiceAfterVat = 0;
    let totalDiscRate = 0;
    let totalInvoiceAfterDisc = 0;
    let tableId = 0;
    let tobagoVatAmount = 0;
    let posType = 1; // القيمة الافتراضية POS
    let banquetDate = null; // تاريخ الحدث
    let workByPriceWithVat;
    if (this.saleInvoice) {
      workByPriceWithVat = this.saleInvoice.inv?.WorkByPriceWithVat;
      driverId = this.saleInvoice.inv?.DriverId || null;
      clientId = this.saleInvoice.inv?.ClientId || null;
      paymentType = this.saleInvoice.inv?.PaymentType;
      // docDate = new Date(this.saleInvoice.inv?.DocDate);
      notes = this.saleInvoice.inv?.Notes;
      bankId = this.saleInvoice.inv?.BankId;
      isPendingPayment = this.saleInvoice.inv?.IsPendingPayment;
      treasuryId = this.saleInvoice.inv?.TreasuryId;
      exchangePrice = this.saleInvoice.inv?.ExchangePrice;
      clientType = this.saleInvoice.inv?.ClientType;
      docType = this.saleInvoice.inv?.DocType;
      storeId = this.saleInvoice.inv?.StoreId;
      isMobile = this.saleInvoice.inv.IsMobile;
      visaTrxType = this.saleInvoice.inv.VisaTrxType;
      visaTrxNo = this.saleInvoice.inv.VisaTrxNo;
      totalDisc = this.saleInvoice.inv.TotalDisc;
      totalInvoiceVatAmount = this.saleInvoice.inv.TotalInvoiceVatAmount;
      totalInvoiceAfterVat = this.saleInvoice.inv.TotalInvoiceAfterVat;
      cash = this.saleInvoice.inv.Cash;
      tableId = this.saleInvoice.inv.TableId;
      visa = this.saleInvoice.inv.Visa;
      debt = this.saleInvoice.inv.Debt;
      salesManId = this.saleInvoice.inv.SalesManId || null;
      totalInvoiceAfterDisc = this.saleInvoice.inv?.TotalInvoiceAfterDisc;
      totalDiscRate = this.saleInvoice.inv.TotalDiscRate;
      tobagoVatAmount = this.saleInvoice.inv.TobagoVatAmount;
      posType = this.saleInvoice.inv?.PosType || 1; // جلب PosType لو موجود
      banquetDate = this.saleInvoice.inv?.BanquetDate
        ? new Date(this.saleInvoice.inv.BanquetDate)
        : null; // جلب تاريخ الحدث
      if (this.saleInvoice.inv.PaymentType == 1) {
        if (
          (this.saleInvoice.inv.Cash && this.saleInvoice.inv.Visa) ||
          this.saleInvoice.inv.Visa
        ) {
          this.payMethodNumber = 3;
        }
        if (this.saleInvoice.inv.Cash && !this.saleInvoice.inv.Visa) {
          this.payMethodNumber = 1;
        }
      }
      if (this.saleInvoice.inv.PaymentType == 2) {
        this.payMethodNumber = 2;
      }
    }
    this.posSaleInvoiceForm = this.fb.group({
      clientId: [clientId, [Validators.required]],
      paymentType: [paymentType],
      workByPriceWithVat: [workByPriceWithVat],
      driverId: [driverId],
      // docDate: [docDate],
      notes: [notes],
      totalDisc: [totalDisc],
      cash: [cash],
      visa: [visa],
      bankId: [bankId],
      updatedTableId: [updatedTableId],
      debt: [debt],
      isPendingPayment: [isPendingPayment],
      treasuryId: [treasuryId],
      exchangePrice: [exchangePrice],
      clientType: [clientType],
      docType: [docType],
      storeId: [storeId],
      isMobile: [isMobile],
      tableId: [tableId],
      visaTrxType: [visaTrxType],
      visaTrxNo: [visaTrxNo],
      totalInvoiceVatAmount: [totalInvoiceVatAmount],
      totalInvoiceAfterVat: [totalInvoiceAfterVat],
      salesManId: [salesManId],
      totalInvoiceAfterDisc: [totalInvoiceAfterDisc],
      totalDiscRate: [totalDiscRate],
      tobagoVatAmount: [tobagoVatAmount],
      posType: [posType, [Validators.required]], // إجباري دايمًا
      banquetDate: [banquetDate], // مش إجباري دلوقتي، هيتحكم فيه PosType
      saleInvoiceDetails: this.fb.array([]),
      saleInvNotesDto: this.fb.array([]),
    });
    if (this.saleInvoice?.inv?.SaleInvoiceDetails?.length) {
      this.displaySaleInvoiceLines();
    }
    this.updateFormValidations(posType);
  }
  updateFormValidations(posType: number): void {
    const clientIdControl = this.posSaleInvoiceForm.get('clientId');
    const banquetDateControl = this.posSaleInvoiceForm.get('banquetDate');

    if (posType === 2) {
      // Banquet: ClientId و BanquetDate إجباري
      clientIdControl?.setValidators([Validators.required]);
      banquetDateControl?.setValidators([Validators.required]);
    } else {
      // POS: ClientId إجباري زي ما هو، BanquetDate مش إجباري
      clientIdControl?.setValidators([Validators.required]); // لو عايز تخلّي ClientId اختياري هنا، شيل Validators.required
      banquetDateControl?.clearValidators();
    }

    clientIdControl?.updateValueAndValidity();
    banquetDateControl?.updateValueAndValidity();
  }
  displaySaleInvoiceLines(): void {
    this.saleInvoice.inv.SaleInvoiceDetails.forEach((line: any, i: number) => {
      let newLine = {
        ...line,
        UnitId: line?.UniteId,
        Id: line.ProductId,
        ItemId: line.ItemID,
        Barcode: line.ProductBarcode,
        Weight: line.Weight,
      };
      this.linesArray.push(this.newLine(newLine));
    });
  }

  get linesArray(): FormArray {
    return this.posSaleInvoiceForm.get('saleInvoiceDetails') as FormArray;
  }

  addNewLine(value?: any, item?: any): void {
    let isItemAddedBefore = this.linesArray?.value.findIndex(
      (line: any) =>
        line?.itemID == value?.ItemId && line?.uniteId === value?.UnitId
    );
    if (isItemAddedBefore >= 0 && this.linesArray?.length) {
      let form = this.linesArray.controls[isItemAddedBefore];
      let quantity = form?.get('quantity')?.value!;
      form.patchValue({ quantity: quantity + 1 });
      this.runCalculations(this.linesArray.length - 1);
      return;
    }
    value = {
      ...value,
      Price: !this.posSaleInvoiceForm.get('workByPriceWithVat')!.value
        ? value.Price
        : 0,
      PriceIncludeVat: this.posSaleInvoiceForm.get('workByPriceWithVat')!.value
        ? value.Price
        : 0,
    };

    this.linesArray.push(this.newLine(value, item));
    if (this.discountField) {
      this.applyDiscount(this.discountField);
      return;
    }
    if (this.posSaleInvoiceForm.get('workByPriceWithVat')!.value) {
      this.priceIncludeVatNew(this.linesArray.length - 1);
    } else {
      this.newInvoiceCalc(this.linesArray.length - 1);
    }
  }

  newLine(value?: any, item?: any): FormGroup {
    let priceIncludeVat = 0;
    let productBarcode;
    let itemID;
    let itemName;
    let uniteId;
    let productId;
    let vat = 0;
    let vatAmount = 0;
    let quantity = 1;
    let balance = 0;
    let price = 0;
    let discount = 0;
    let discountPercent = 0;
    let totalPriceAfterVat = 0;
    let totalPriceAfterDiscount = 0;
    let isProductFree = false;
    let productGtin;
    let patchCode;
    let expirationDate;
    let count = 0;
    let notes;
    let tobagoVat = 0;
    let weight = 0;
    let tobagoVatAmount = 0;
    if (value) {
      priceIncludeVat = value.PriceIncludeVat;
      discountPercent = value.DiscountPercent;
      productBarcode = value.Barcode;
      itemID = value.ItemId;
      itemName = value.NameAr;
      uniteId = value.UnitId;
      productId = value.Id;
      vat = value.Vat;
      vatAmount = value.VatAmount;
      quantity = value.Quantity || 1;
      balance = value.Balance;
      price = value.Price;
      discount = value.Discount || 0;
      totalPriceAfterVat = value.TotalPriceAfterVat;
      notes = value.Notes;
      weight = value.Weight;
      totalPriceAfterDiscount = value?.TotalPriceAfterDiscount;
      isProductFree = item ? item.IsProductFree : value?.IsProductFree;
      productGtin = value?.ProductGtin;
      patchCode = value.PatchCode;
      expirationDate = value.ExpirationDate
        ? new Date(value.ExpirationDate)
        : null;
      count = value.Count;
      notes = value?.Notes;
      tobagoVat = value?.TobagoVat;
      tobagoVatAmount = value?.TobagoVatAmount;
    }
    return this.fb.group({
      priceIncludeVat: [priceIncludeVat],
      productBarcode: [productBarcode],
      discountPercent: [discountPercent],
      itemID: [itemID],
      itemName: [itemName],
      uniteId: [uniteId],
      vat: [vat],
      vatAmount: [vatAmount],
      productId: [productId],
      quantity: [quantity],
      balance: [balance],
      price: [price],
      weight: [weight],
      discount: [discount],
      totalPriceAfterVat: [totalPriceAfterVat],
      isProductFree: [isProductFree],
      productGtin: [productGtin],
      patchCode: [patchCode],
      expirationDate: [expirationDate],
      count: [count],
      notes: [notes],
      totalPriceAfterDiscount: [totalPriceAfterDiscount],
      tobagoVat: [tobagoVat],
      tobagoVatAmount: [tobagoVatAmount],
    });
  }

  remove(i: number): void {
    this.linesArray.removeAt(i);
    this.getTotalsOfInvoice();
  }

  fillPaymentMethodWithTotal(): void {
    let paymentType = this.posSaleInvoiceForm.get('paymentType')!.value;
    let totalInvoiceAfterVat = this.posSaleInvoiceForm.get(
      'totalInvoiceAfterVat'
    )!.value;
    let visa = this.posSaleInvoiceForm.get('visa')!.value;
    const paymentValues: any = {
      1: { cash: totalInvoiceAfterVat - visa, debt: 0 },
      2: { debt: totalInvoiceAfterVat - visa, cash: 0 },
    };
    if (paymentValues[paymentType]) {
      this.posSaleInvoiceForm.patchValue(paymentValues[paymentType]);
    }
  }

  changeInVisa(ev: any): void {
    if (ev.value >= 0) {
      let paymentType = this.posSaleInvoiceForm.get('paymentType')!.value;
      let totalInvoiceAfterVat = this.posSaleInvoiceForm.get(
        'totalInvoiceAfterVat'
      )!.value;
      let cash = this.posSaleInvoiceForm.get('cash')!.value;
      let debt = this.posSaleInvoiceForm.get('debt')!.value;
      const paymentValues: any = {
        1: { cash: totalInvoiceAfterVat - debt - ev.value },
        2: { debt: totalInvoiceAfterVat - cash - ev.value },
      };
      if (paymentValues[paymentType]) {
        this.posSaleInvoiceForm.patchValue(paymentValues[paymentType]);
      }
    }
  }

  changeInCash(ev: any): void {
    if (ev.value >= 0) {
      let val = ev.value;
      let totalInvoiceAfterVat = this.posSaleInvoiceForm.get(
        'totalInvoiceAfterVat'
      )!.value;
      let visa = this.posSaleInvoiceForm.get('visa')!.value;
      this.posSaleInvoiceForm.patchValue({
        debt: totalInvoiceAfterVat - visa - val,
      });
    }
  }

  getItemsAndGroups(clientId: number): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService
        .get(
          `${generalLookupsApi}/GetItemGroupsAndItemsAndUnits?clientId=${clientId}`
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.itemsAndGroups = res.Obj;
              this.groups = [
                { NameAr: this.translate.instant('all') },
                ...this.itemsAndGroups?.ItemGroups,
              ];
              this.filteredGroups = this.groups;
              if (this.itemsAndGroups?.ItemGroups?.length) {
                this.getItemsInGroup(this.groups[0]);
              }
              this.loadingService.stop();
            }
          })
        )
    );
  }

  getItemsInGroup(group: any, i = 0): void {
    this.groupItems = this.itemsAndGroups?.ItemUnits.filter(
      (item: any) => item.ItemGroupId === group.Id
    );
    if (!this.groupItems.length) {
      this.groupItems = this.itemsAndGroups?.ItemUnits;
    }
    this.filteredItems = this.groupItems;
    this.activeGroup = i + 1;
  }

  changeClient(ev: any): void {
    if (!ev) return;
    console.log(ev);
    this.getItemsAndGroups(ev.Id);
    this._clientId = ev.Id;
    this.customClient = [ev];
    if (ev?.DefaultDiscPer) {
      this.posSaleInvoiceForm.patchValue({
        totalDiscRate: ev?.DefaultDiscPer || 0,
      });
      this.applyDiscount('discountPercent');
    } else {
      this.posSaleInvoiceForm.patchValue({
        totalDiscRate: 0,
      });
      this.discountField = null;
    }
  }

  runCalculations(i: number): void {
    let form = this.linesArray.controls[i];
    let price: any = form.get('price')?.value;
    let quantity: any = form.get('quantity')?.value;
    let discount: any = form.get('discount')?.value;
    let tobagoVat: any = form.get('tobagoVat')?.value;
    let tobagoVatAmount: any = form.get('tobagoVatAmount')?.value || 0;
    let vat: any = form.get('vat')?.value;
    let totalPriceAfterVat: any = form.get('totalPriceAfterVat')?.value;
    let totalPriceAfterDiscount: any = form.get(
      'totalPriceAfterDiscount'
    )?.value;
    price = this.helpers.roundToDecimal(this.roundToTwoNums, price);
    let p1 = this.helpers.roundToDecimal(this.roundToTwoNums, price * quantity);
    totalPriceAfterDiscount = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      p1 - discount
    );
    if (tobagoVat) {
      tobagoVatAmount = (totalPriceAfterDiscount * tobagoVat) / 100;
      totalPriceAfterDiscount += tobagoVatAmount;
    }
    let p3 = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      totalPriceAfterDiscount * vat
    );
    let vatAmount = this.helpers.roundToDecimal(this.roundToTwoNums, p3 / 100);

    totalPriceAfterVat = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      totalPriceAfterDiscount + vatAmount
    );
    form.patchValue({
      totalPriceAfterVat,
      vatAmount: vatAmount + tobagoVatAmount,
      totalPriceAfterDiscount,
      tobagoVatAmount,
    });
    this.getTotalsOfInvoice();
  }
  //////////////////////////////////////////////////////////////////////////////////////////////////////
  getLineTotalPrice(i: number): number {
    let form = this.linesArray.controls[i];
    let price: any = form.get('price')?.value;
    let quantity: any = form.get('quantity')?.value;
    if (price) {
      price = this.helpers.roundToDecimal(this.roundToTwoNums, price);
      form.patchValue({ price });
    }
    return price
      ? this.helpers.roundToDecimal(this.roundToTwoNums, price * quantity)
      : 0;
  }
  getLineAfterDiscount(i: number): number {
    let form = this.linesArray.controls[i];
    if (this.appliedDiscount == 'lineDiscountPercent') {
      let discountPercent: any = form.get('discountPercent')?.value;
      form.patchValue({
        discount: (this.getLineTotalPrice(i) * discountPercent) / 100,
      });
    }
    let discount: any = form.get('discount')?.value;
    return this.helpers.roundToDecimal(
      this.roundToTwoNums,
      this.getLineTotalPrice(i) - discount
    );
  }

  getLineTobagoVatAmount(i: number): number {
    let form = this.linesArray.controls[i];
    let tobagoVat: any = form.get('tobagoVat')?.value;
    let tobagoVatAmount = 0;
    if (tobagoVat) {
      let val = (this.getLineAfterDiscount(i) * tobagoVat) / 100;
      tobagoVatAmount = this.helpers.roundToDecimal(this.roundToTwoNums, val);
    }
    return tobagoVatAmount;
  }

  getLineAfterTobagoBeforeVat(i: number) {
    let afterDiscount = this.getLineAfterDiscount(i);
    let tobagoVatAmount = this.getLineTobagoVatAmount(i);
    return this.helpers.roundToDecimal(
      this.roundToTwoNums,
      afterDiscount + tobagoVatAmount
    );
  }

  getLineVatAmount(i: number): number {
    let form = this.linesArray.controls[i];
    let vat: any = this.customClient[0]?.VatClient ? form.get('vat')?.value : 0;
    let amount = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      this.getLineAfterTobagoBeforeVat(i) * vat
    );
    return this.helpers.roundToDecimal(this.roundToTwoNums, amount / 100);
  }

  getLineAfterVat(i: number): number {
    return this.helpers.roundToDecimal(
      this.roundToTwoNums,
      this.getLineAfterTobagoBeforeVat(i) + this.getLineVatAmount(i)
    );
  }

  newInvoiceCalc(i: number): void {
    let form = this.linesArray.controls[i];
    let tobagoVatAmount = this.getLineTobagoVatAmount(i);
    let totalPriceAfterDiscount = this.getLineAfterTobagoBeforeVat(i);
    let vatAmount = this.getLineVatAmount(i);
    let totalPriceAfterVat = this.getLineAfterVat(i);
    form.patchValue({
      totalPriceAfterVat,
      priceIncludeVat: totalPriceAfterVat,
      vatAmount,
      totalPriceAfterDiscount,
      tobagoVatAmount,
    });
    this.getTotalsOfInvoice();
  }

  applyTotalAfterVatScreenSetting(i: number) {
    this.posSaleInvoiceForm.patchValue({
      workByPriceWithVat: true,
    });
    let form = this.linesArray.controls[i];
    let totalPriceAfterVat = form.get('totalPriceAfterVat')?.value || 0;
    let quantity = form.get('quantity')?.value || 1;
    let vat = form.get('vat')?.value || 0;
    let vatRate = 1 + vat / 100;
    let discount = form.get('discount')?.value || 0;
    let totalDisc = this.posSaleInvoiceForm.get('totalDisc')?.value || 0;
    let discountPercent = form.get('discountPercent')?.value || 0;

    if (this.appliedDiscount == 'totalDisc') {
      this.posSaleInvoiceForm.patchValue({ totalDiscRate: discountPercent });
    }
    discount = (totalPriceAfterVat * discountPercent) / 100;
    // if (this.appliedDiscount == 'totalDiscRate') {
    //   discount = (totalPriceAfterVat * discountPercent) / 100;
    // }
    let totalPriceAfterDiscount = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      totalPriceAfterVat - discount
    );
    let priceWithoutVat = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      totalPriceAfterDiscount / vatRate
    );
    let vatAmount = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      totalPriceAfterDiscount - priceWithoutVat
    );
    let price = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      priceWithoutVat / quantity
    );
    let priceIncludeVat = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      totalPriceAfterDiscount / quantity
    );
    form.patchValue({
      price,
      priceIncludeVat,
      vatAmount,
      discountPercent,
      discount,
      totalPriceAfterDiscount: priceWithoutVat,
    });
    // if (this.appliedDiscount == 'totalDiscRate') {
    //   this.applyInvoiceTotalDiscPercent();
    // }
    this.getTotalsOfInvoice();
  }

  changeLineDiscount(i: number): void {
    let form = this.linesArray.controls[i];
    let discount: any = form.get('discount')?.value;
    let discountPercent = this.getLineTotalPrice(i)
      ? (discount / this.getLineTotalPrice(i)) * 100
      : 0;
    form.patchValue({ discountPercent });
    this.newInvoiceCalc(i);
  }

  getLinesPriceAfterVat() {
    return this.linesArray.controls
      .map((line: any) => line.value?.['totalPriceAfterVat'] || 0)
      .reduce((acc, curr) => acc + curr, 0);
  }

  applyInvoiceTotalDiscountVal(): void {
    let totalDisc = this.posSaleInvoiceForm.get('totalDisc')!.value;
    let totalInvoiceAfterVat = this.getLinesPriceAfterVat();
    let totalInvoiceBeforeDiscount = this.getLinesArrayTotalBeforeDiscount();
    let totalDiscRate = 0;
    if (this.posSaleInvoiceForm.get('workByPriceWithVat')!.value) {
      let value = this.helpers.roundToDecimal(
        this.roundToTwoNums,
        totalInvoiceAfterVat
      );
      totalDiscRate = (totalDisc / value) * 100;
      this.linesArray.controls.forEach((control, i: number) => {
        control.patchValue({ discountPercent: totalDiscRate });
        this.applyTotalAfterVatScreenSetting(i);
      });
    } else {
      totalDiscRate = this.helpers.roundToDecimal(
        this.roundToTwoNums,
        (totalDisc / totalInvoiceBeforeDiscount) * 100
      );
      this.linesArray.controls.forEach((control, i: number) => {
        control.patchValue({
          discountPercent: totalDiscRate,
        });
        this.changeLineDiscountPercent(i);
      });
    }
    this.posSaleInvoiceForm.patchValue({ totalDiscRate });
  }

  changeLineDiscountPercent(i: number): void {
    let form = this.linesArray.controls[i];
    let discountPercent: any = form.get('discountPercent')?.value;
    form.patchValue({
      discount: (this.getLineTotalPrice(i) * discountPercent) / 100,
    });
    this.newInvoiceCalc(i);
  }

  changeInInvoiceTotalDiscPercent(): void {
    let totalDiscRate = this.posSaleInvoiceForm.get('totalDiscRate')!.value;
    this.linesArray.controls.forEach((control, i: number) => {
      control.patchValue({
        discountPercent: totalDiscRate,
      });
      if (this.posSaleInvoiceForm.get('workByPriceWithVat')!.value) {
        this.applyTotalAfterVatScreenSetting(i);
      } else {
        this.changeLineDiscountPercent(i);
      }
    });
  }

  // ///////////////////////////////////////////////////////////////////////////////////////////////////////

  getLinesArrayTotalBeforeDiscount() {
    return this.linesArray.controls
      .map((line: any) => line.value?.['price'] * line.value?.['quantity'] || 0)
      .reduce((acc, curr) => acc + curr, 0);
  }

  applyDiscount(type?: string): void {
    this.discountField = type;
    let totalDisc = this.posSaleInvoiceForm.get('totalDisc')!.value;
    let totalDiscRate = this.posSaleInvoiceForm.get('totalDiscRate')!.value;
    let totalPriceBeforeVat = this.getLinesArrayTotalBeforeDiscount();
    if (this.discountField == 'discountPercent') {
      totalDisc = (totalDiscRate / 100) * totalPriceBeforeVat;
      this.posSaleInvoiceForm.patchValue({ totalDisc });
    }
    this.linesArray.controls.forEach((control, i: number) => {
      let price = control.get('price')?.value;
      let quantity = control.get('quantity')?.value;
      let totalBeforeDiscount = price * quantity;
      let p1 = totalPriceBeforeVat
        ? totalBeforeDiscount / totalPriceBeforeVat
        : 0;
      let lineDisc = p1 * totalDisc;
      control.patchValue({ discount: lineDisc });
      this.calculateDiscountInLines(i, 'discountValue');
    });
  }

  calculateDiscountInLines(i: any, type?: string) {
    let form = this.linesArray.controls[i];
    let quantity: any = form.get('quantity')?.value;
    let price: any = form.get('price')?.value;
    let discount: any = form.get('discount')?.value;
    let discountPercent: any = form.get('discountPercent')?.value;
    let totalBeforeDiscount = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      price * quantity
    );
    if (type === 'discountValue') {
      discountPercent = (discount / totalBeforeDiscount) * 100;
      form.patchValue({ discountPercent });
    } else {
      discount = (discountPercent / 100) * totalBeforeDiscount;
      form.patchValue({ discount });
    }
    this.runCalculations(i);
  }

  getTotalsOfInvoice(): void {
    let totalInvoiceBeforeDiscount = this.getLinesArrayTotalBeforeDiscount();
    let totalInvoiceAfterVat = this.helpers.formArrayTotals(
      this.linesArray,
      'totalPriceAfterVat'
    );
    let tobagoVatAmount = this.helpers.formArrayTotals(
      this.linesArray,
      'tobagoVatAmount'
    );
    let totalInvoiceVatAmount = this.helpers.formArrayTotals(
      this.linesArray,
      'vatAmount'
    );
    let totalDisc = this.helpers.formArrayTotals(this.linesArray, 'discount');
    let totalDiscRate = 0;
    if (this.posSaleInvoiceForm.get('workByPriceWithVat')!.value) {
      totalDiscRate = totalInvoiceAfterVat
        ? this.helpers.roundToDecimal(
            this.roundToTwoNums,
            (totalDisc / totalInvoiceAfterVat) * 100
          )
        : 0;
    } else {
      totalDiscRate = totalInvoiceBeforeDiscount
        ? this.helpers.roundToDecimal(
            this.roundToTwoNums,
            (totalDisc / totalInvoiceBeforeDiscount) * 100
          )
        : 0;
    }

    let totalInvoiceAfterDisc = this.helpers.formArrayTotals(
      this.linesArray,
      'totalPriceAfterDiscount'
    );
    this.posSaleInvoiceForm.patchValue({
      totalInvoiceAfterVat: this.helpers.roundToDecimal(
        this.roundToTwoNums,
        totalInvoiceAfterVat
      ),
      tobagoVatAmount: this.helpers.roundToDecimal(
        this.roundToTwoNums,
        tobagoVatAmount
      ),
      totalInvoiceVatAmount: this.helpers.roundToDecimal(
        this.roundToTwoNums,
        totalInvoiceVatAmount
      ),
      totalInvoiceAfterDisc: this.helpers.roundToDecimal(
        this.roundToTwoNums,
        totalInvoiceAfterDisc
      ),
    });

    switch (this.appliedDiscount) {
      case 'totalDisc': {
        this.posSaleInvoiceForm.patchValue({ totalDiscRate });
        break;
      }
      case 'totalDiscRate': {
        this.posSaleInvoiceForm.patchValue({ totalDisc });
        break;
      }
      default: {
        this.posSaleInvoiceForm.patchValue({ totalDisc, totalDiscRate });
      }
    }

    this.fillPaymentMethodWithTotal();
  }

  deleteAllLines(): void {
    this.linesArray.clear();
    this.getTotalsOfInvoice();
  }

  changeInlinePrice(i: number) {
    this.posSaleInvoiceForm.patchValue({
      workByPriceWithVat: false,
    });
    this.newInvoiceCalc(i);
  }

  paymentChange(ev: any): void {
    if (ev.target.value == 1) {
      this.payMethodNumber = 1;
      this.posSaleInvoiceForm.patchValue({ paymentType: 1 });
    }
    if (ev.target.value == 2) {
      this.payMethodNumber = 2;
      this.posSaleInvoiceForm.patchValue({ paymentType: 2 });
    }
    if (ev.target.value == 3) {
      this.payMethodNumber = 3;
      this.posSaleInvoiceForm.patchValue({ paymentType: 1 });
    }
    this.fillPaymentMethodWithTotal();
  }

  toggleDetailsSection(): void {
    this.showSideDetails.set(!this.showSideDetails());
  }

  prevSlide(): void {
    this.slickCarousel.slickPrev();
  }

  nextSlide(): void {
    this.slickCarousel.slickNext();
  }

  onAfterChange(ev: any): void {
    this.currentSlidePage = Math.floor(ev.currentSlide / this.slidesToShow) + 1;
    this.updateButtonStates();
  }

  breakpoint(ev: any) {
    this.updateButtonStates();
  }

  updateButtonStates(): void {
    this.isPrevDisabled =
      this.currentSlidePage <= 1 || this.filteredGroups.length === 0;
    this.isNextDisabled =
      this.currentSlidePage >=
        Math.ceil(this.filteredGroups.length / this.slidesToShow) ||
      this.filteredGroups.length === 0;
  }

  page(ev: any): void {
    this.pageNo = ev;
  }

  notAllowedPriceInLines(arr: any[]): boolean {
    return arr.some((line) => line['price'] <= 0 && !line['isProductFree']);
  }

  resetForm(): void {
    this.posSaleInvoiceForm.patchValue({
      clientId: null,
      paymentType: 1,
      // docDate: new Date(),
      notes: null,
      bankId: null,
      isPendingPayment: false,
      treasuryId: null,
      exchangePrice: 1,
      clientType: null,
      docType: null,
      //change
      // storeId: 1,
      storeId: this.invoiceInitObj?.empStore || 1,
      isMobile: false,
      visaTrxType: null,
      visaTrxNo: null,
      totalDisc: 0,
      totalInvoiceVatAmount: 0,
      totalInvoiceAfterVat: 0,
      cash: 0,
      visa: 0,
      debt: 0,
      salesManId: null,
      posType: 1,
      banquetDate: null,
      totalInvoiceAfterDisc: 0,
    });
    this.linesArray.clear();
    this.activeGroup = 1;
    this.updateFormValidations(1);
  }

  priceIncludeVatNew(i: number) {
    this.posSaleInvoiceForm.patchValue({
      workByPriceWithVat: true,
    });
    let form = this.linesArray.controls[i];
    let priceIncludeVat = form.get('priceIncludeVat')?.value || 0;
    let _priceWithoutVat = form.get('price')?.value || 0;
    let quantity = form.get('quantity')?.value || 1;
    let vat = form.get('vat')?.value || 0;
    let vatRate = 1 + vat / 100;
    let discount = form.get('discount')?.value || 0;
    let discountPercent = form.get('discountPercent')?.value || 0;

    if (this.appliedDiscount == 'totalDisc') {
      this.posSaleInvoiceForm.patchValue({ totalDiscRate: discountPercent });
    }
    discount = (priceIncludeVat * discountPercent) / 100;
    let totalPriceAfterDiscount = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      priceIncludeVat
      // - discount
    );
    let priceWithoutVat = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      totalPriceAfterDiscount / vatRate
    );
    let vatAmount = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      (totalPriceAfterDiscount - priceWithoutVat) * quantity
    );
    let price = this.helpers.roundToDecimal(
      this.roundToTwoNums,
      priceWithoutVat
    );
    form.patchValue({
      price,
      vatAmount,
      discountPercent,
      discount,
      priceIncludeVat: priceIncludeVat,
      totalPriceAfterDiscount: priceWithoutVat * quantity,
      totalPriceAfterVat: priceIncludeVat * quantity,
    });
    this.getTotalsOfInvoice();
  }

  openShiftDetails(): void {
    const offCanvasRef = this.offcanvasService.open(ShiftDataComponent, {
      position: this.translate.currentLang == 'ar' ? 'start' : 'end',
      scroll: true,
      panelClass: 'w-100 w-md-75 w-lg-50',
    });
  }

  openRestrictionsDetails(): void {
    const offCanvasRef = this.offcanvasService.open(
      RestrictionsDetailsComponent,
      {
        position: this.translate.currentLang == 'ar' ? 'start' : 'end',
        scroll: true,
        panelClass: 'w-100 w-md-75',
        animation: true,
      }
    );
    offCanvasRef.componentInstance.restrictionsDetails = this.saleInvoice.gl;
  }

  openNotesClassificationsDrawer(): void {
    const offCanvasRef = this.offcanvasService.open(
      NotesClassificationsDrawerComponent,
      {
        position: this.translate.currentLang == 'ar' ? 'start' : 'end',
        scroll: true,
        panelClass: 'w-100 w-md-75',
        animation: true,
      }
    );
    offCanvasRef.componentInstance.notesClassifications =
      this.saleInvoice?.inv?.SaleInvNotes;
    offCanvasRef.result.then((result) => {
      if (result) {
        result.forEach((obj: any) => {
          this.addNewClassification({
            NoteText: obj?.noteText,
            NoteSubject: obj?.noteSubject,
            Id: obj?.id,
            SaleInvoiceId: obj?.invoiceId,
          });
        });
      }
    });
  }

  get classificationsArray(): FormArray {
    return this.posSaleInvoiceForm.get('saleInvNotesDto') as FormArray;
  }

  addNewClassification(value?: any) {
    if (value) {
      this.classificationsArray.push(this.newClassification(value));
      return;
    }
    this.classificationsArray.push(this.newClassification());
  }

  newClassification(value?: any) {
    let saleInvoiceId;
    let id;
    let noteText;
    let noteSubject;
    if (value) {
      id = value.Id;
      saleInvoiceId = value?.SaleInvoiceId;
      noteText = value.NoteText;
      noteSubject = value.NoteSubject;
    }
    return this.fb.group({
      id: [id],
      noteText: [noteText],
      noteSubject: [noteSubject],
      saleInvoiceId: [saleInvoiceId],
    });
  }

  saveAndPost() {
    let formValue = {
      ...this.posSaleInvoiceForm.value,
      saleInvoiceDetails: this.linesArray.value.filter(
        (item: any) => item['itemID']
      ),
      saleInvNotesDto: this.classificationsArray.value,
    };

    if (!formValue.saleInvoiceDetails.length) {
      this.toast.show('addAtLeastOneItem', { classname: Toast.error });
      return;
    }

    if (this.notAllowedPriceInLines(formValue.saleInvoiceDetails)) {
      this.toast.show('checkPriceInItems', { classname: Toast.error });
      return;
    }

    this.helpers.cleanNullValues(formValue);
    this.loadingService.start();

    if (this.workWithRestaurants && !this.saleInvoice) {
      const tableId = this.route.snapshot.paramMap.get('tableId');
      if (tableId) {
        formValue.tableId = tableId;
      }
    }

    formValue.saveAndPost = true;

    const resetSaveAndPost = () => {
      formValue.saveAndPost = false;
    };

    const handleRequest = (request$: Observable<any>) => {
      return firstValueFrom(
        request$.pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              // Check for Geidea payment
              if (res.Obj?.GeideaSessionId) {
                console.log('Geidea Session ID:', res.Obj.GeideaSessionId);
                // Redirect to Geidea HPP
                const hppUrl = `https://api.ksamerchant.geidea.net/acceptance/iframe/v2?sessionId=${res.Obj.GeideaSessionId}`;
                window.location.href = hppUrl; // Redirect to HPP
                // Optional: Use iframe instead
                // this.showIframe(hppUrl);
              } else {
                // Non-Geidea flow (existing behavior)
                this.toast.show(Toast.posted, {
                  classname: Toast.success,
                });

                if (!this.saleInvoice) {
                  this.resetForm();
                  if (
                    this.invoiceInitObj?.PrintInvAuto &&
                    !this.helpers.getItemFromLocalStorage('USER_PROFILE')
                      ?.BranchSettings?.ApproveInvoice
                  ) {
                    this.helpers.printPdf(
                      `${apiUrl}/XtraAndPOS_SaleInvoices/PrintInvoice`,
                      res.Obj.Id
                    );
                  }
                  if (this.workWithRestaurants) {
                    this.router.navigateByUrl('/restaurant/dashboard');
                  }
                } else {
                  if (this.workWithRestaurants) {
                    this.router.navigateByUrl('/restaurant/dashboard');
                  } else {
                    this.router.navigateByUrl('/pos');
                  }
                }
              }
            } else {
              this.toast.show(res?.Message || 'Request failed', {
                classname: Toast.error,
              });
            }
          }),
          catchError((error) => {
            this.toast.show('An error occurred', { classname: Toast.error });
            console.error('API Error:', error);
            return throwError(error);
          }),
          finalize(() => {
            resetSaveAndPost();
            this.loadingService.stop();
          })
        )
      );
    };

    if (this.saleInvoice && this.saleInvoice?.inv?.Status >= 1) {
      return handleRequest(
        this.dataService.put(
          `${apiUrl}/XtraAndPOS_SaleInvoiceReqNew/EditSaleInvReq?id=${this.saleInvoice?.inv?.Id}`,
          formValue
        )
      );
    }

    return handleRequest(
      this.dataService.post(
        `${apiUrl}/XtraAndPos_StoreInvoices/CreateInvoiceForMobile`,
        formValue
      )
    );
  }
  showIframe(hppUrl: string) {
    const iframe = document.createElement('iframe');
    iframe.src = hppUrl;
    iframe.width = '100%';
    iframe.height = '600px';
    const container = document.getElementById('payment-container');
    if (container) {
      container.appendChild(iframe);
    } else {
      console.error('Payment container not found');
    }
  }

  getItemImage(item: any) {
    let itemWithImg = item.ItemUnits.find(
      (obj: any) => obj?.ItemImages?.length
    );
    return itemWithImg?.ItemImages[0]?.Image;
  }

  submit(): void {
    let formValue = {
      ...this.posSaleInvoiceForm.value,
      // docDate: this.helpers.formatDate(
      //   this.posSaleInvoiceForm.value.docDate,
      //   this.invoiceInitObj?.IsGold
      // ),
      banquetDate: this.posSaleInvoiceForm.value.banquetDate
        ? this.helpers.formatDate(
            this.posSaleInvoiceForm.value.banquetDate,
            this.invoiceInitObj?.IsGold
          )
        : null,
      saleInvoiceDetails: this.linesArray.value.filter(
        (item: any) => item['itemID']
      ),
      saleInvNotesDto: this.classificationsArray.value,
    };
    if (!formValue.saleInvoiceDetails.length) {
      this.toast.show('addAtLeastOneItem', { classname: Toast.error });
      return;
    }
    if (this.notAllowedPriceInLines(formValue.saleInvoiceDetails)) {
      this.toast.show('checkPriceInItems', { classname: Toast.error });
      return;
    }
    this.helpers.cleanNullValues(formValue);
    this.loadingService.start();
    if (this.workWithRestaurants && !this.saleInvoice) {
      const tableId = this.route.snapshot.paramMap.get('tableId');

      if (tableId) {
        formValue.tableId = tableId;
      }
    }
    if (this.saleInvoice && this.saleInvoice?.inv?.Status >= 1) {
      firstValueFrom(
        this.dataService
          .put(
            `${apiUrl}/XtraAndPOS_SaleInvoiceReqNew/EditSaleInvReq?id=${this.saleInvoice?.inv?.Id}`,
            formValue
          )
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.loadingService.stop();
                this.toast.show(Toast.updated, { classname: Toast.success });
                if (this.workWithRestaurants) {
                  this.router.navigateByUrl('/restaurant/dashboard');
                } else {
                  this.router.navigateByUrl('/pos');
                }
              }
            })
          )
      );
      return;
    }
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPos_StoreInvoices/CreateInvoiceForMobile`,
          formValue
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.toast.show(Toast.added, { classname: Toast.success });
              this.resetForm();

              if (this.workWithRestaurants) {
                this.router.navigateByUrl('/restaurant/dashboard');
              }
              // if (this.invoiceInitObj.InvoiceThem == 17) {
              //   this.openReport(res.Obj);
              // }
              if (
                this.invoiceInitObj?.PrintInvAuto &&
                !this.helpers.getItemFromLocalStorage(USER_PROFILE)
                  ?.BranchSettings?.ApproveInvoice &&
                !this.workWithRestaurants
              ) {
                this.openReport(res.Obj);
                // this.helpers.printPdf(
                //   `${apiUrl}/XtraAndPOS_SaleInvoices/PrintInvoice`,
                //   res.Obj.Id
                // );
              }
            }
          })
        )
    );
  }

  branchThemData(): void {
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPos_StoreInvoices/GetBranchThem?invoiceId`)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.branchThem = res.Obj;
            }
          })
        )
    );
  }

  openReport(rowData: any): void {
    if (this.invoiceInitObj.InvoiceThem == 17) {
      this.ibsonReportService.openSehaReport(rowData);
    } else {
      this.helpers.printPdf(
        `${apiUrl}/XtraAndPOS_SaleInvoices/PrintInvoice`,
        rowData.Id,
        {
          PrintType: 2,
        }
      );
    }
  }

  saveAndPrint() {
    let formValue = {
      ...this.posSaleInvoiceForm.value,
      // docDate: this.helpers.formatDate(
      //   this.posSaleInvoiceForm.value.docDate,
      //   this.invoiceInitObj?.IsGold
      // ),
      saleInvoiceDetails: this.linesArray.value.filter(
        (item: any) => item['itemID']
      ),
      saleInvNotesDto: this.classificationsArray.value,
    };
    if (!formValue.saleInvoiceDetails.length) {
      this.toast.show('addAtLeastOneItem', { classname: Toast.error });
      return;
    }
    if (this.notAllowedPriceInLines(formValue.saleInvoiceDetails)) {
      this.toast.show('checkPriceInItems', { classname: Toast.error });
      return;
    }
    this.helpers.cleanNullValues(formValue);
    this.loadingService.start();
    if (this.workWithRestaurants && !this.saleInvoice) {
      const tableId = this.route.snapshot.paramMap.get('tableId');

      if (tableId) {
        formValue.tableId = tableId;
      }
    }
    if (this.saleInvoice && this.saleInvoice?.inv?.Status >= 1) {
      firstValueFrom(
        this.dataService
          .put(
            `${apiUrl}/XtraAndPOS_SaleInvoiceReqNew/EditSaleInvReqAndPrint?id=${this.saleInvoice?.inv?.Id}`,
            formValue
          )
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.loadingService.stop();
                this.toast.show(Toast.updated, { classname: Toast.success });
                if (this.workWithRestaurants) {
                  this.router.navigateByUrl('/restaurant/dashboard');
                } else {
                  this.router.navigateByUrl('/pos');
                }
              }
            })
          )
      );
      return;
    }
    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPos_StoreInvoices/CreateInvoiceForMobile`,
          formValue
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.toast.show(Toast.added, { classname: Toast.success });
              this.resetForm();
              if (this.workWithRestaurants) {
                this.loadingService.start();

                firstValueFrom(
                  this.dataService
                    .get(
                      `${apiUrl}/XtraAndPOS_SaleInvoices/PrintRestaurantsInvoice?id=${res.Obj.Id}`
                    )
                    .pipe(
                      tap((res) => {
                        if (res?.IsSuccess) {
                          this.toast.show(Toast.success, {
                            classname: Toast.success,
                          });

                          this.loadingService.stop();
                          this.router.navigateByUrl('/restaurant/dashboard');
                        }
                      })
                    )
                );
              }
            }
          })
        )
    );
  }
  increaseQuantity(i: number): void {
    const form = this.linesArray.controls[i];
    let quantity = form.get('quantity')?.value || 0;
    form.patchValue({ quantity: quantity + 1 });
    this.runCalculations(i);
  }

  decreaseQuantity(i: number): void {
    const form = this.linesArray.controls[i];
    let quantity = form.get('quantity')?.value || 0;
    if (quantity <= 1) {
      this.linesArray.removeAt(i);
    } else {
      form.patchValue({ quantity: quantity - 1 });
      this.runCalculations(i);
    }
    this.getTotalsOfInvoice();
  }
}
