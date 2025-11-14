import { CommonModule, DatePipe } from '@angular/common';
import { Component, ElementRef, inject, OnDestroy, OnInit, QueryList, ViewChildren } from '@angular/core';
import {
  FormBuilder,
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { apiUrl, buyInvoiceReturnApi } from '@constants/api.constant';
import { PAGE_SIZE } from '@constants/general.constant';
import { Toast } from '@enums/toast.enum';
import { IPagination } from '@models/IPagination.model';
import { NgbModal, NgbPaginationModule } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { TableService } from '@services/table.service';
import { ToastService } from '@services/toast-service';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { NgxSpinnerService } from 'ngx-spinner';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { TableModule } from 'primeng/table';
import { firstValueFrom, map, Subscription, tap } from 'rxjs';
import * as JsBarcode from "jsbarcode";
@Component({
  selector: 'app-print-items-group-barcode',
  standalone: true,
  imports: [
    TableModule,
    MultiSelectModule,
    ButtonModule,
    TranslateModule,
    SubmitButtonComponent,
    FormsModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    CommonModule,
    InlineSVGModule,
    FormatValuePipe,
    RouterModule,
    EbtikarSelectComponent,
    NgbPaginationModule,
  ],
  templateUrl: './print-items-group-barcode.component.html',
})
export class PrintItemsGroupBarcodeComponent implements OnInit {
  fb = inject(FormBuilder);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  tableService = inject(TableService);
  translate = inject(TranslateService);
  loadingService = inject(LoadingService);
  printForm: FormGroup;
  invoiceNumber = new FormControl();
  itemsGroups: any;
  branchThem = 0;
  @ViewChildren('quantityInput') quantityInputs!: QueryList<ElementRef>;
  cols: any[] = [
    { field: 'NameAr', header: 'NameAr' },
    { field: 'Quantity', header: 'Quantity' },
  ];

  ngOnInit(): void {
      this.initForm();
      this.getItemsGroups()
      this.branchThemData();
  }
  initForm(): void {
    let invoiceNumber;
    let quantity;
    let itemName;
    let groupid;
    this.printForm = this.fb.group({
      invoiceNumber: [invoiceNumber, [Validators.required]],
      itemName: [itemName],
      quantity: [quantity],
      groupid: [groupid],
    });
  }
  purchaseInvoice: any;
  purchaseInvoiceLines :any ;
  byGroup =false;
  isCheckboxVisible=true;
  changeCheckBox() {
    this.byGroup = !this.byGroup;
    this.isCheckboxVisible = false;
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
  getItemsGroup(){
    this.loadingService.start();
    firstValueFrom(
      this.dataService
        .get(
          `${apiUrl}/ExtraAndPOS_Client/GetItemUnitGroup?id=${this
            .printForm.get('groupid')?.value}`
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.purchaseInvoice = res.Obj.items;
            }
          })
        )
    );
  }
  searchInvoiceNumber(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService
        .get(
          `${apiUrl}/XtraAndPos_BuyInvoiceReturnNew/GetBuyInvoiceToReturn?DocNo=${+this
            .invoiceNumber.value}`
        )
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.purchaseInvoice = res.Obj.invoice.BuyInvoiceDetails;
            }
          })
        )
    );
  }
  getItemsGroups(): void {
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/XtraAndPos_StorageReportsNew/stotageReportInit`)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.itemsGroups = res.Obj;
            }
          })
        )
    );
  }
  reportData: any;
  private openAndPrintReport(htmlReports: string, drawBarcodes: boolean = false) {
    const newWin = window.open("");
    if (newWin) {
      newWin.document.open();
      newWin.document.write(htmlReports);
      newWin.document.close();

      if (drawBarcodes) {
        setTimeout(() => {
          this.reportData.forEach((item: any, index: number) => {
            const canvas = newWin.document.getElementById(`barcodeCanvas_${index}`) as HTMLCanvasElement;
            if (canvas) {
              JsBarcode(canvas, item.Barcode, {
                format: "CODE128",
                width: 2,
                height: 50,
                displayValue: false,
              });

              const img = newWin.document.createElement('img');
              img.src = canvas.toDataURL('image/png');
              canvas.replaceWith(img);
              img.style.height='7mm';
              img.style.width='29mm';
            }
          });

          setTimeout(() => newWin.print(), 1000);
        }, 500);
      } else {
        setTimeout(() => newWin.print(), 1000);
      }
    }
  }

  submit() {
    this.loadingService.start();
    const tableData = this.purchaseInvoice.map((row: any, index: any) => ({
      ItemId: row.Id || null,
      Quantity: Number(this.quantityInputs.toArray()[index]?.nativeElement?.value) || 1,
    }));

    const generateReport = (res: any) => {
      let htmlReports = '';
      this.reportData = res.Obj;
      this.reportData.forEach((item: any, index: number) => {
        const barcodeCanvasId = `barcodeCanvas_${index}`;
        const price = Number(item.Price) || 0;
        const pageBreak = index < this.reportData.length - 1 ? 'page-break-after: always;' : '';
        if (this.branchThem === 35) {
          htmlReports += `
            <div class="page" style="
              width: 20mm;
              height: 40mm;
              margin: 0 auto;
              margin-bottom: 3mm;
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              ${pageBreak}">
              <div style="text-align: center">
              <canvas id="${barcodeCanvasId}" style="display: block; margin: 5px auto;"></canvas>
              <p style="font-size: 12px; margin: 0; font-weight: bold;">${item.Barcode}</p>
                <p style="font-size: 14px; margin: 0; font-weight: bold;">${price.toFixed(2)} ريال</p>
              <p style="font-size: 10px; margin: 0; font-weight: bold;">مركز دار القصر للبصريات</p>
              </div>
            </div>`;
        } else {
          // التنسيق القديم (60mm × 37.3mm)
          const vat = Number(item.VAT || item.Vat) || 0;
          const priceAfterVAT = price * (1 + vat / 100);
          htmlReports += `
            <div class="page" style="
              width: 60mm;
              height: 37.3mm;
              margin: 0 auto;
              margin-bottom: 3mm;
              display: flex;
              justify-content: center;
              ${pageBreak}">
              <div style="display: flex; height: 100%; align-items: center; justify-content: center;">
                <div style="width: 48mm; text-align: center; margin-top: 25mm;">
                  <p style="font-size: 12px; margin: 0; font-weight: bold;">${item.NameAr}</p>
                  <canvas id="${barcodeCanvasId}" style="display: block; margin: 5px auto;"></canvas>
                  <p style="display: block; margin-top: -3px; font-size: 12px; font-weight: bold;">${item.Barcode}</p>
                </div>
                <div style="width: 12mm; text-align: center; margin-top: 22mm;">
                  <div style="font-size: 12px; margin-bottom: 5px;">السعر</div>
                  <div style="font-size: 14px; font-weight: bold;">${priceAfterVAT.toFixed(2)}</div>
                  <div style="font-size: 10px; margin-top: 2mm;">شامل الضريبة</div>
                </div>
              </div>
            </div>`;
        }
      });
      this.loadingService.stop();
      return htmlReports;
    };

    if (this.isCheckboxVisible) {
      firstValueFrom(
        this.dataService
          .get(`${apiUrl}/XtraAndPos_StorageReportsNew/PrintBarcodeByBuyInvoice?docNo=${this.invoiceNumber.value}`)
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.reportData = res.Obj;
                const htmlReports = generateReport(res);
                this.openAndPrintReport(htmlReports, true);
              }
            })
          )
      );
    } else {
      firstValueFrom(
        this.dataService
          .post(`${apiUrl}/XtraAndPos_StorageReportsNew/ItemGroupsBarcodeData`, tableData)
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.reportData = res.Obj;
                const htmlReports = generateReport(res);
                this.openAndPrintReport(htmlReports, true);
              }
            })
          )
      );
    }
  }
}