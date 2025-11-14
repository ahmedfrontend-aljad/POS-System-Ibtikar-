import {
  map,
  tap,
  Subscription,
  debounceTime,
  firstValueFrom,
  distinctUntilChanged,
} from 'rxjs';
import {
  FormGroup,
  FormArray,
  FormBuilder,
  FormControl,
  ReactiveFormsModule,
  Validators,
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
import { InlineSVGModule } from 'ng-inline-svg-2';
import { DataService } from '@services/data.service';
import { trackBy } from '@constants/general.constant';
import { ToastService } from '@services/toast-service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { apiUrl, bedsApi, generalLookupsApi } from '@constants/api.constant';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { Component, inject, OnInit, signal, ViewChild } from '@angular/core';
import { RentDetailsComponent } from '../rent-details/rent-details.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { EbtikarFilterDropdownComponent } from '@components/ebtikar-filter-dropdown/ebtikar-filter-dropdown.component';
import { NotesClassificationsDrawerComponent } from 'src/app/pages/sales/sales-invoice/notes-classifications-drawer/notes-classifications-drawer.component';
import { RentglListListComponent } from '../rent-gl-list/rent-gl-list.component';
import { AddClientShortcutComponent } from 'src/app/pages/clients/clients/add-client-shortcut/add-client-shortcut.component';
import { NgxSpinnerService } from 'ngx-spinner';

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
    EbtikarFilterDropdownComponent,
  ],
  selector: 'app-add-rent-bed',
  templateUrl: './add-rent-bed.component.html',
})
export class AddRentBedComponent implements OnInit {
  @ViewChild('slickModal') slickCarousel!: SlickCarouselComponent;
  pageNo = 1;
  activeFloor = 1;
  slidesToShow = 0;
  rentUnit: any;
  rooms: any[] = [];
  beds: any[] = [];
  filteredBeds: any[] = [];
  filteredRooms: any[] = [];
  currentSlidePage = 1;
  isPrevDisabled = true;
  isNextDisabled = false;
  invoiceInitObj: any = {};
  customClient: any[] = [];
  rentUnitForm: FormGroup;
  groupsSearchControl = new FormControl();
  itemsSearchControl = new FormControl();
  totalDiscountControl = new FormControl();
  filterRoomControl = new FormControl(2);
  showSideDetails = signal(true);
  subs: Subscription[] = [];
  roomBeds: any[];
  roundToTwoNums = true;
  payMethodNumber = 1;
  trackBy = trackBy;
  IsMustOpenShift: boolean;
  shiftData: any;
  clientsApi = `${generalLookupsApi}/CustomerByTerm`;
  statusList = [
    { name: 'all', value: 1 },
    { name: 'available', value: 2 },
  ];

  fb = inject(FormBuilder);
  toast = inject(ToastService);
  route = inject(ActivatedRoute);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  translate = inject(TranslateService);
  loadingService = inject(LoadingService);
  offcanvasService = inject(NgbOffcanvas);
  modal = inject(NgbModal);
  router = inject(Router);
  spinner = inject(NgxSpinnerService);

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

  ngOnInit(): void {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.rentUnit),
        tap(async (res) => {
          if (res?.IsSuccess) {
            this.rentUnit = {
              ...res?.Obj?.rentUnitDto,
              totalCredit: res?.Obj?.CrAmount,
              totalDebt: res?.Obj?.DrAmount,
              gl: res?.Obj?.Gl,
            };
            this.customClient = [
              {
                Id: this.rentUnit?.ClientId,
                NameAr: this.rentUnit?.ClientName,
              },
            ];
          }
        })
      )
    );
    this.rentUnitInit();
    this.getNumberOfItemsPerSlide();
    this.initForm();
    this.subs.push(
      this.translate.onLangChange.subscribe(async (res) => {
        this.currentSlidePage = 0;
        this.slideConfig = {
          ...this.slideConfig,
          rtl: res.lang === 'ar' ? true : false,
        };
        this.slickCarousel.slickGoTo(0);
        this.updateButtonStates();
      })
    );
    this.subs.push(
      this.groupsSearchControl.valueChanges
        .pipe(
          distinctUntilChanged(),
          debounceTime(500),
          tap((res) => {
            this.filterFloors();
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
  }

  checkIfUserShiftOpened(): void {
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/ExtraAndPOS_Shift/IsUserShiftOpened`)
        .pipe(
          tap((res) => {
            if (
              res?.Obj?.IsUserShiftOpened &&
              (res?.Obj?.IsMustOpenShift ||
                res?.Obj?.IsMustOpenShift == undefined)
            ) {
              this.IsMustOpenShift = true;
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

  filterFloors(): void {
    const searchTerm = this.groupsSearchControl.value?.toLowerCase();
    let buildingId = this.rentUnitForm.get('buildingId')!.value;
    this.spinner.show();
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPOS_Building/GetBuildingUnites?id=${buildingId}`)
        .pipe(
          tap((res) => {
            this.spinner.hide();
            this.filteredRooms = res.Obj.rooms;
            if (searchTerm) {
              this.filteredRooms = this.filteredRooms?.filter((floor) => {
                const matchesArabic = searchTerm
                  ? floor.NameAr?.includes(searchTerm)
                  : true;
                const matchesEnglish = searchTerm
                  ? floor.NameEn?.toLowerCase().includes(searchTerm)
                  : true;
                return matchesArabic || matchesEnglish;
              });
            }
            this.activeFloor = searchTerm || buildingId ? 0 : 1;
            this.currentSlidePage = 1;
            this.updateButtonStates();
          })
        )
    );
  }

  filterItems(): void {
    const searchTerm = this.itemsSearchControl?.value?.toLowerCase();
    let buildingId = this.rentUnitForm.get('buildingId')!.value;
    this.pageNo = 1;
    this.filteredBeds = this.beds.filter((room) => {
      const matchesArabic = searchTerm
        ? room.NameAr?.includes(searchTerm)
        : true;
      const matchesEnglish = searchTerm
        ? room.NameEn?.toLowerCase().includes(searchTerm)
        : true;
      const matchesBuildingId = buildingId
        ? room.BuildingId == buildingId
        : true;

      return (matchesArabic || matchesEnglish) && matchesBuildingId;
    });
  }

  rentUnitInit(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService.get(`${bedsApi}/RoomComponentInit`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.loadingService.stop();
            this.invoiceInitObj = res.Obj;
            this.rooms = [
              { NameAr: this.translate.instant('all') },
              ...this.invoiceInitObj?.Rooms,
            ];
            this.beds = this.invoiceInitObj.Beds;
            this.filteredRooms = this.rooms;
            this.filteredBeds = this.beds;
            this.updateButtonStates();
            if (!this.rentUnit) {
              this.customClient = [this.invoiceInitObj?.defaultClient];
              this.rentUnitForm.patchValue({
                clientId: this.invoiceInitObj?.defaultClient?.Id || null,
              });
            }
          }
        })
      )
    );
  }

  changedStatus(ev: any): void {
    if (!ev) return;
    this.beds =
      ev.value === 1
        ? this.invoiceInitObj?.Beds
        : this.invoiceInitObj?.availablebeds;
    this.filteredBeds = this.beds;
  }

  openClientShortCut(): void {
    const modalRef = this.modal.open(AddClientShortcutComponent, {
      scrollable: true,
    });
  }

  initForm(): void {
    let insuranceValue = 0;
    let id;
    let branchId;
    let notes;
    let docDate = new Date();
    let docNo;
    let docType;
    let clientName;
    let clientId;
    let totalInvoice = 0;
    let totalDisc = 0;
    let totalInvoiceAfterDisc = 0;
    let totalInvoiceVatAmount = 0;
    let totalInvoiceAfterVat = 0;
    let cash = 0;
    let visa = 0;
    let debt = 0;
    let paymentType = 1;
    let exchangePrice = 1;
    let rentFromDate = new Date();
    let rentToDate;
    let buildingId;
    if (this.rentUnit) {
      insuranceValue = this.rentUnit.InsuranceValue;
      id = this.rentUnit.Id;
      branchId = this.rentUnit.BranchId;
      notes = this.rentUnit?.Notes;
      docDate = new Date(this.rentUnit?.DocDate);
      rentFromDate = new Date(this.rentUnit?.RentFromDate);
      rentToDate = new Date(this.rentUnit?.RentToDate);
      docNo = this.rentUnit?.DocNo;
      docType = this.rentUnit?.DocType;
      clientName = this.rentUnit?.ClientName;
      clientId = this.rentUnit?.ClientId || null;
      totalInvoice = this.rentUnit?.TotalInvoice;
      totalDisc = this.rentUnit.TotalDisc;
      totalInvoiceAfterDisc = this.rentUnit.TotalInvoiceAfterDisc;
      totalInvoiceVatAmount = this.rentUnit.TotalInvoiceVatAmount;
      totalInvoiceAfterVat = this.rentUnit.TotalInvoiceAfterVat;
      cash = this.rentUnit.Cash;
      visa = this.rentUnit.Visa;
      debt = this.rentUnit.Debt;
      paymentType = this.rentUnit?.PaymentType;
      exchangePrice = this.rentUnit?.ExchangePrice;
      buildingId = this.rentUnit?.BuildingId;
      if (this.rentUnit.PaymentType == 1 && this.rentUnit.Cash) {
        this.payMethodNumber = this.rentUnit.Cash && this.rentUnit.Visa ? 2 : 1;
      }
      if (this.rentUnit.PaymentType == 2) {
        this.payMethodNumber = 3;
      }
    }
    this.rentUnitForm = this.fb.group({
      insuranceValue: [insuranceValue],
      id: [id],
      branchId: [branchId],
      docNo: [docNo],
      clientName: [clientName],
      clientId: [clientId],
      paymentType: [paymentType],
      docDate: [docDate],
      notes: [notes],
      totalDisc: [totalDisc],
      cash: [cash],
      visa: [visa],
      debt: [debt],
      exchangePrice: [exchangePrice],
      docType: [docType],
      buildingId: [buildingId],
      totalInvoice: [totalInvoice],
      totalInvoiceAfterDisc: [totalInvoiceAfterDisc],
      totalInvoiceVatAmount: [totalInvoiceVatAmount],
      totalInvoiceAfterVat: [totalInvoiceAfterVat],
      rentFromDate: [rentFromDate, [Validators.required]],
      rentToDate: [rentToDate],
      rentUnitDetailsDto: this.fb.array([]),
      // saleInvNotesDto: this.fb.array([]),
    });
    if (this.rentUnit?.RentUnitDetailsDto?.length) {
      this.displayRentUnitLines();
    }
  }

  displayRentUnitLines(): void {
    this.rentUnit.RentUnitDetailsDto.forEach((line: any, i: number) => {
      this.addNewLine(line);
    });
  }

  get linesArray(): FormArray {
    return this.rentUnitForm.get('rentUnitDetailsDto') as FormArray;
  }

  addNewLine(value?: any): void {
    this.linesArray.push(this.newLine(value));
  }

  newLine(value?: any): FormGroup {
    let id;
    let nameAr;
    let nameEn;
    let branchId;
    let notes;
    let rentUnitId;
    let rentUnitNo;
    let buildingId;
    let roomComponentId;
    let floorId;
    let roomId;
    let roomCapacity;
    let roomType;
    let capacity;
    let rentFromDate;
    let rentToDate;
    let price = 0;
    let quantity = 1;
    let totalPrice = 0;
    let totalPriceAfterVat = 0;
    let totalPriceAfterDiscount = 0;
    let discount = 0;
    let vat = 0;
    let vatAmount = 0;
    let costCenterId;
    let costCenterName;
    if (value) {
      id = value?.Id;
      nameAr = value?.NameAr;
      nameEn = value?.NameEn;
      branchId = value?.BranchId;
      notes = value?.Notes;
      rentUnitId = value?.RentUnitId;
      rentUnitNo = value?.RentUnitNo;
      buildingId = value?.BuildingId;
      floorId = value?.FloorId;
      roomId = value?.RoomId;
      roomCapacity = value?.RoomCapacity;
      roomType = value?.RoomType;
      capacity = value?.Capacity;
      rentFromDate = value?.RentFromDate;
      rentToDate = value?.RentToDate;
      price = value?.Price;
      quantity = value?.Quantity;
      vat = value.Vat;
      totalPrice = value.TotalPrice;
      vatAmount = value.VatAmount;
      discount = value.Discount;
      totalPriceAfterVat = value.TotalPriceAfterVat;
      totalPriceAfterDiscount = value?.TotalPriceAfterDiscount;
      costCenterId = value.CostCenterId || null;
      costCenterName = value?.CostCenterName;
      roomComponentId = value?.RoomComponentId;
    }
    return this.fb.group({
      id: [id],
      nameAr: [nameAr],
      nameEn: [nameEn],
      branchId: [branchId],
      rentUnitId: [rentUnitId],
      rentUnitNo: [rentUnitNo],
      buildingId: [buildingId],
      roomComponentId: [roomComponentId],
      floorId: [floorId],
      roomId: [roomId],
      roomCapacity: [roomCapacity],
      roomType: [roomType],
      capacity: [capacity],
      rentFromDate: [rentFromDate],
      rentToDate: [rentToDate],
      totalPrice: [totalPrice],
      vat: [vat],
      vatAmount: [vatAmount],
      quantity: [quantity],
      price: [price],
      discount: [discount],
      totalPriceAfterVat: [totalPriceAfterVat],
      notes: [notes],
      totalPriceAfterDiscount: [totalPriceAfterDiscount],
      costCenterId: [costCenterId],
      costCenterName: [costCenterName],
    });
  }

  remove(i: number): void {
    this.linesArray.removeAt(i);
    this.getTotalsOfInvoice();
  }

  fillPaymentMethodWithTotal(): void {
    let paymentType = this.rentUnitForm.get('paymentType')!.value;
    let totalNet = this.rentUnitForm.get('totalInvoiceAfterVat')!.value;
    let visa = this.rentUnitForm.get('visa')!.value;
    const paymentValues: any = {
      1: { cash: totalNet - visa, debt: 0 },
      2: { debt: totalNet - visa, cash: 0 },
    };
    if (paymentValues[paymentType]) {
      this.rentUnitForm.patchValue(paymentValues[paymentType]);
    }
  }

  changeInVisa(ev: any): void {
    if (ev.value >= 0) {
      let paymentType = this.rentUnitForm.get('paymentType')!.value;
      let totalNet = this.rentUnitForm.get('totalInvoiceAfterVat')!.value;
      let cash = this.rentUnitForm.get('cash')!.value;
      let debt = this.rentUnitForm.get('debt')!.value;
      const paymentValues: any = {
        1: { cash: totalNet - debt - ev.value },
        2: { debt: totalNet - cash - ev.value },
      };
      if (paymentValues[paymentType]) {
        this.rentUnitForm.patchValue(paymentValues[paymentType]);
      }
    }
  }

  changeInCash(ev: any): void {
    if (ev.value >= 0) {
      let val = ev.value;
      let totalNet = this.rentUnitForm.get('totalInvoiceAfterVat')!.value;
      let visa = this.rentUnitForm.get('visa')!.value;
      this.rentUnitForm.patchValue({
        debt: totalNet - visa - val,
      });
    }
  }

  selectedBuilding(ev: any): void {
    this.filterFloors();
    this.filterItems();
  }

  getRoomsInFloors(floor: any, i = 0): void {
    // let beds = this.invoiceInitObj?.Beds;
    let beds =
      this.filterRoomControl.value === 2
        ? this.invoiceInitObj?.availablebeds
        : this.invoiceInitObj?.Beds;

    this.roomBeds = beds.filter((room: any) => room.Roomid === floor.Id);

    if (floor?.NameAr == 'الكل') {
      this.roomBeds = this.invoiceInitObj?.Beds;
    }
    this.filteredBeds = this.roomBeds;
    this.activeFloor = i + 1;
  }

  changeClient(ev: any): void {
    if (!ev) return;
    this.customClient = [ev];
    this.rentUnitForm.patchValue({
      clientName: ev?.NameAr,
    });
  }

  applyDiscount(): void {
    let totalNet = this.rentUnitForm.get('totalNet')!.value;
    let allDiscountValue = this.totalDiscountControl.value / totalNet;
    this.linesArray.controls.forEach((control, i: number) => {
      let totalPriceAfterVat: any = control.get('totalPriceAfterVat')?.value;
      let vatAmount: any = control.get('vatAmount')?.value;
      let discount = totalPriceAfterVat * allDiscountValue - vatAmount;
      control.patchValue({ discount });
    });
  }

  getTotalsOfInvoice(): void {
    let totalInvoice = this.helpers.formArrayTotals(
      this.linesArray,
      'totalPrice'
    );
    let totalInvoiceAfterVat = this.helpers.formArrayTotals(
      this.linesArray,
      'totalPriceAfterVat'
    );
    let totalInvoiceVatAmount = this.helpers.formArrayTotals(
      this.linesArray,
      'vatAmount'
    );
    let totalDisc = this.helpers.formArrayTotals(this.linesArray, 'discount');
    let totalInvoiceAfterDisc = this.helpers.formArrayTotals(
      this.linesArray,
      'totalPriceAfterDiscount'
    );
    this.rentUnitForm.patchValue({
      totalInvoice: this.helpers.roundToDecimal(
        this.roundToTwoNums,
        totalInvoice
      ),
      totalInvoiceAfterVat: this.helpers.roundToDecimal(
        this.roundToTwoNums,
        totalInvoiceAfterVat
      ),
      totalInvoiceVatAmount: this.helpers.roundToDecimal(
        this.roundToTwoNums,
        totalInvoiceVatAmount
      ),
      totalDisc: this.helpers.roundToDecimal(this.roundToTwoNums, totalDisc),
      totalPriceBeforeVat: this.helpers.roundToDecimal(
        this.roundToTwoNums,
        totalInvoiceAfterDisc
      ),
    });
    this.paymentChange({
      target: { value: this.payMethodNumber },
    });
  }

  deleteAllLines(): void {
    this.linesArray.clear();
    this.getTotalsOfInvoice();
  }

  paymentChange(ev: any): void {
    if (ev.target.value == 1) {
      this.payMethodNumber = 1;
      this.rentUnitForm.patchValue({ paymentType: 1 });
    }
    if (ev.target.value == 2) {
      this.payMethodNumber = 2;
      this.rentUnitForm.patchValue({ paymentType: 1 });
    }
    if (ev.target.value == 3) {
      this.payMethodNumber = 3;
      this.rentUnitForm.patchValue({ paymentType: 2 });
    }
    this.fillPaymentMethodWithTotal();
  }

  toggleDetailsSection(): void {
    this.showSideDetails.set(!this.showSideDetails());
    this.slickCarousel.unslick();
    this.slickCarousel.initSlick();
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
      this.currentSlidePage <= 1 || this.filteredRooms.length === 0;

    this.isNextDisabled =
      this.currentSlidePage >=
        Math.ceil(this.filteredRooms.length / this.slidesToShow) ||
      this.filteredRooms.length === 0;
  }

  page(ev: any): void {
    this.pageNo = ev;
  }

  openRestrictionsDetails(): void {
    const offCanvasRef = this.offcanvasService.open(RentglListListComponent, {
      position: this.translate.currentLang == 'ar' ? 'start' : 'end',
      scroll: true,
      panelClass: 'w-100 w-md-75',
      animation: true,
    });
    offCanvasRef.componentInstance.glList = this.rentUnit.gl;
    offCanvasRef.componentInstance.glTotalCredit = this.rentUnit.totalCredit;
    offCanvasRef.componentInstance.glTotalDebt = this.rentUnit.totalDebt;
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
      this.rentUnit?.inv?.SaleInvNotes;
    offCanvasRef.result.then((result) => {
      if (result) {
        result.forEach((obj: any) => {
          this.addNewClassification({
            NoteText: obj?.noteText,
            NoteSubject: obj?.noteSubject,
            Id: obj?.id,
            rentUnitId: obj?.invoiceId,
          });
        });
      }
    });
  }

  get classificationsArray(): FormArray {
    return this.rentUnitForm.get('saleInvNotesDto') as FormArray;
  }

  addNewClassification(value?: any) {
    if (value) {
      this.classificationsArray.push(this.newClassification(value));
      return;
    }
    this.classificationsArray.push(this.newClassification());
  }

  newClassification(value?: any) {
    let rentUnitId;
    let id;
    let noteText;
    let noteSubject;
    if (value) {
      id = value.Id;
      rentUnitId = value?.rentUnitId;
      noteText = value.NoteText;
      noteSubject = value.NoteSubject;
    }
    return this.fb.group({
      id: [id],
      noteText: [noteText],
      noteSubject: [noteSubject],
      rentUnitId: [rentUnitId],
    });
  }

  openUnitDetails(unit: any): void {
    const modalRef = this.modal.open(RentDetailsComponent);
    modalRef.componentInstance.unit = unit;
    modalRef.result.then((res) => {
      if (res) {
        this.addNewLine(res);
        this.getTotalsOfInvoice();
        this.fillPaymentMethodWithTotal();
      }
    });
  }

  viewUnitDetails(i: number, unitId: any) {
    let form = this.linesArray.controls[i];
    let unit = this.beds.find((room) => room.Id === unitId);
    const modalRef = this.modal.open(RentDetailsComponent);
    modalRef.componentInstance.unit = unit;
    modalRef.componentInstance.line = form.value;
    modalRef.result.then((res) => {
      if (res) {
        form.patchValue({
          rentFromDate: res?.RentFromDate,
          rentToDate: res?.RentToDate,
          price: res?.Price,
          quantity: res?.Quantity,
          vat: res.Vat,
          totalPrice: res.TotalPrice,
          vatAmount: res.VatAmount,
          discount: res.Discount,
          totalPriceAfterVat: res.TotalPriceAfterVat,
          totalPriceAfterDiscount: res?.TotalPriceAfterDiscount,
        });
        this.getTotalsOfInvoice();
        this.fillPaymentMethodWithTotal();
      }
    });
  }

  resetForm() {
    this.rentUnitForm.patchValue({
      id: null,
      branchId: null,
      notes: null,
      docDate: new Date(),
      docNo: null,
      docType: null,
      clientName: null,
      clientId: null,
      totalInvoice: 0,
      totalDisc: 0,
      totalInvoiceAfterDisc: 0,
      totalInvoiceVatAmount: 0,
      totalInvoiceAfterVat: 0,
      cash: 0,
      visa: 0,
      debt: 0,
      paymentType: 1,
      exchangePrice: 1,
      rentFromDate: new Date(),
      rentToDate: null,
      buildingId: null,
    });
    this.linesArray.clear();
    this.activeFloor = 1;
  }

  submit(): void {
    let formValue = {
      ...this.rentUnitForm.value,
      isRentBeds: this.router.url.includes('rentBeds') ? true : false,
      docDate: this.helpers.formatDate(this.rentUnitForm.value.docDate, true),
      rentToDate: this.helpers.formatDate(
        this.rentUnitForm.value.rentToDate,
        true
      ),
      rentFromDate: this.helpers.formatDate(
        this.rentUnitForm.value.rentFromDate,
        true
      ),
      rentUnitDetailsDto: this.linesArray.value.filter(
        (item: any) => item['roomId']
      ),
      // saleInvNotesDto: this.classificationsArray.value,
    };
    if (!formValue.rentUnitDetailsDto.length) {
      this.toast.show('addAtLeastOneItem', { classname: Toast.error });
      return;
    }
    this.helpers.cleanNullValues(formValue);
    this.loadingService.start();
    if (this.rentUnit) {
      firstValueFrom(
        this.dataService
          .put(
            `${apiUrl}/XtraAndPOS_RentUnit/UpdateRentUnite?id=${formValue.id}`,
            formValue
          )
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.loadingService.stop();
                this.toast.show(Toast.updated, { classname: Toast.success });
                this.router.navigateByUrl('/rent-units');
                if (this.invoiceInitObj?.PrintInvAuto) {
                  this.helpers.printPdf(
                    `${apiUrl}/XtraAndPOS_rentUnits/PrintInvoice`,
                    res.Obj.Id
                  );
                }
              }
            })
          )
      );
      return;
    }
    firstValueFrom(
      this.dataService
        .post(`${apiUrl}/XtraAndPOS_RentUnit/CreateRentUnite`, formValue)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.toast.show(Toast.added, { classname: Toast.success });
              // this.router.navigateByUrl('/rent-units');
              this.resetForm();
              this.rentUnitInit();
              if (this.invoiceInitObj?.PrintInvAuto) {
                this.helpers.printPdf(
                  `${apiUrl}/XtraAndPOS_rentUnits/PrintInvoice`,
                  res.Obj.Id
                );
              }
            }
          })
        )
    );
  }
}
