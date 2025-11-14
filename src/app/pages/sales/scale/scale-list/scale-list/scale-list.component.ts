import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { TableModule } from 'primeng/table';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { LoadingService } from '@services/loading.service';
import { HelpersService } from '@services/helpers.service';
import { CustomTableService } from '@services/custom-table.service';
import { NgbModal, NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { firstValueFrom, map, Subscription, tap } from 'rxjs';
import { Toast } from '@enums/toast.enum';
import { apiUrl } from '@constants/api.constant';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { ScaleComponent } from '../../scale.component';

@Component({
  standalone: true,
  imports: [
    TableModule,
    FormsModule,
    ButtonModule,
    MultiSelectModule,
    TranslateModule,
    FormatValuePipe
  ],
  selector: 'app-scale-list',
  templateUrl: './scale-list.component.html'
})
export class ScaleListComponent implements OnInit, OnDestroy {
  scaleEntries: any[] = [];
  changedColumns: any;
  allColumns: any[] = [];
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  tableStorage = 'scale-list-table';
  defaultStorage = 'scale-list-default-selected';
  defaultSelected: any[] = [
    { field: 'ScaleBarcode', header: 'scaleBarcode' },
    { field: 'ProductCodeStart', header: 'productCodeStart' },
    { field: 'ProductCodeLength', header: 'productCodeLength' },
    { field: 'WeightStart', header: 'weightStart' },
    { field: 'WeightLength', header: 'weightLength' },
  ];

  modal = inject(NgbModal);
  toast = inject(ToastService);
  dataService = inject(DataService);
  loadingService = inject(LoadingService);
  tableService = inject(CustomTableService);
  translate = inject(TranslateService);
  offcanvasService = inject(NgbOffcanvas);
  helpers = inject(HelpersService);

  async ngOnInit() {
    await this.getScaleEntries();
    await this.initTableColumns();
    this.subs.push(
      this.translate.onLangChange.subscribe(async () => {
        await this.initTableColumns();
      })
    );
  }

  async getScaleEntries(): Promise<void> {
    this.loadingService.start();
    try {
      const response = await firstValueFrom(
        this.dataService.get(`${apiUrl}/XtraAndPos_ScaleEntry/GetAllScaleEntries`).pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.scaleEntries = res.Obj;
            }
          })
        )
      );
    } catch {
      this.toast.show('حدث خطأ أثناء تحميل إعدادات الميزان', { classname: Toast.error });
    } finally {
      this.loadingService.stop();
    }
  }

  async initTableColumns() {
    [this.allColumns, this.changedColumns, this._selectedColumns] =
      await this.tableService.initTableColumns(
        this.scaleEntries[0] || [
          'ScaleBarcode',
          'ProductCodeStart',
          'ProductCodeLength',
          'WeightStart',
          'WeightLength',
          'PriceStart',
          'PriceLength',
          'DecimalPosition',
          'Separator'
        ],
        this.defaultSelected,
        this.defaultStorage,
        this._selectedColumns
      );
  }

  changeInHideShow(ev: any): void {
    this._selectedColumns = this.tableService.hideShowColumns(
      ev,
      this._selectedColumns,
      this.defaultStorage,
      this.tableStorage
    );
  }

  columnsReorder(ev: any): void {
    this._selectedColumns = ev.columns;
    this.helpers.setItemToLocalStorage(this.defaultStorage, ev.columns);
  }

  openScaleDrawer(scaleEntry?: any): void {
    const offCanvasRef = this.offcanvasService.open(ScaleComponent, {
      position: this.translate.currentLang == 'ar' ? 'start' : 'end',
      scroll: true,
      panelClass: 'w-100 w-md-75 w-lg-50'
    });
    offCanvasRef.componentInstance.scaleEntry = scaleEntry;
    offCanvasRef.result.then(async (result) => {
      if (result) {
        await this.getScaleEntries();
      }
    });
  }

  delete(scaleEntry: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteScaleEntry',
      description: 'areYouSureToDelete',
      name: scaleEntry.ScaleBarcode
    };
    modalRef.result.then((res) => {
      if (res) {
        this.loadingService.start();
        firstValueFrom(
          this.dataService.delete(`${apiUrl}/XtraAndPos_ScaleEntry/DeleteScaleEntry?id=${scaleEntry.Id}`).pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.loadingService.stop();
                this.toast.show('تم الحذف بنجاح', { classname: Toast.success });
                this.getScaleEntries();
              } else {
                this.toast.show(res?.Message || 'فشل الحذف', { classname: Toast.error });
              }
            })
          )
        );
      }
    });
  }

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe());
  }
}
