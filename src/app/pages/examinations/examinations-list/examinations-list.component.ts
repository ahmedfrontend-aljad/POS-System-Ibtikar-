import { TableModule } from 'primeng/table';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { CommonModule } from '@angular/common';
import { apiUrl } from '@constants/api.constant';
import { ActivatedRoute } from '@angular/router';
import { DataService } from '@services/data.service';
import { MultiSelectModule } from 'primeng/multiselect';
import { NgbModal, NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { firstValueFrom, map, Subscription, tap } from 'rxjs';
import { CustomTableService } from '@services/custom-table.service';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { AddExaminationComponent } from '../add-examination/add-examination.component';
import { Toast } from '@enums/toast.enum';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { ToastService } from '@services/toast-service';

@Component({
  standalone: true,
  imports: [
    TableModule,
    FormsModule,
    ButtonModule,
    CommonModule,
    TranslateModule,
    FormatValuePipe,
    MultiSelectModule,
  ],
  selector: 'app-examinations-list',
  templateUrl: './examinations-list.component.html',
})
export class ExaminationsListComponent implements OnInit, OnDestroy {
  examinationsList: any[];
  changedColumns: any;
  allColumns: any[] = [];
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  tableStorage = 'examinations-list-table';
  defaultStorage = 'examinations-list-default-selected';
  printPdfApi = `${apiUrl}/XtraAndPOS_MedicalReport/GetExamReport`;
  defaultSelected: any[] = [
    { field: 'ClientName', header: 'ClientName' },
    { field: 'ClientNameNote', header: 'clientNameNote' },
    { field: 'Phone', header: 'phoneNumber' },
    { field: 'StartTime', header: 'startTime' },
    { field: 'EndTime', header: 'endTime' },
    { field: 'Price', header: 'Price' },
    { field: 'Notes', header: 'notes' },
  ];

  modal = inject(NgbModal);
  toast = inject(ToastService);
  route = inject(ActivatedRoute);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  translate = inject(TranslateService);
  offcanvasService = inject(NgbOffcanvas);
  loadingService = inject(LoadingService);
  tableService = inject(CustomTableService);

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.examinations),
        tap((res) => {
          if (res.IsSuccess) {
            this.examinationsList = res.Obj.examination;
          }
        })
      )
    );
    await this.InitTable();
  }

  async InitTable() {
    await this.initTableColumns();
    this.subs.push(
      this.translate.onLangChange.subscribe(async () => {
        await this.initTableColumns();
      })
    );
  }

  async initTableColumns() {
    [this.allColumns, this.changedColumns, this._selectedColumns] =
      await this.tableService.initTableColumns(
        this.examinationsList[0] ||
          this.defaultSelected.map((obj) => obj.field),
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

  getExaminations(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService
        .get(`${apiUrl}/IXtraAndPOS_Examination/GetAllExaminationNew`)
        .pipe(
          tap(async (res) => {
            if (res.IsSuccess) {
              this.examinationsList = res.Obj.examination;
              await this.InitTable();
              this.loadingService.stop();
            }
          })
        )
    );
  }

  openExaminationDrawer(city?: any): void {
    const offCanvasRef = this.offcanvasService.open(AddExaminationComponent, {
      position: this.translate.currentLang == 'ar' ? 'start' : 'end',
      scroll: true,
      panelClass: 'w-100 w-md-75 w-lg-50',
    });
    offCanvasRef.componentInstance.city = city;
    offCanvasRef.result.then((result) => {
      if (result) {
        this.getExaminations();
      }
    });
  }

  delete(item: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteExamination',
      description: `areYouSureToDelete`,
      name: this.helpers.getTranslatedName(item),
    };
    modalRef.result.then((res) => {
      if (res) {
        this.loadingService.start();
        firstValueFrom(
          this.dataService
            .delete(
              `${apiUrl}/IXtraAndPOS_Examination/DeleteExamination?id=${item.ExaminationId}`
            )
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getExaminations();
                }
              })
            )
        );
      }
    });
  }

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe);
  }
}
