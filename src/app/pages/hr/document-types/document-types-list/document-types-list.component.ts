import { Toast } from '@enums/toast.enum';
import { TableModule } from 'primeng/table';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { DataService } from '@services/data.service';
import { docTypesApi } from '@constants/api.constant';
import { ToastService } from '@services/toast-service';
import { MultiSelectModule } from 'primeng/multiselect';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { firstValueFrom, map, Subscription, tap } from 'rxjs';
import { CustomTableService } from '@services/custom-table.service';
import { NgbModal, NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { AddDocumentTypeComponent } from '../add-document-type/add-document-type.component';

@Component({
  standalone: true,
  imports: [
    TableModule,
    FormsModule,
    CommonModule,
    ButtonModule,
    TranslateModule,
    FormatValuePipe,
    MultiSelectModule,
  ],
  selector: 'app-document-types-list',
  templateUrl: './document-types-list.component.html',
})
export class DocumentTypesListComponent implements OnInit, OnDestroy {
  changedColumns: any;
  documentTypes: any[];
  allColumns: any[] = [];
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  tableStorage = 'document-types-list-table';
  defaultStorage = 'document-types-list-default-selected';
  defaultSelected: any[] = [
    { field: 'NameAr', header: 'NameAr' },
    { field: 'NameEn', header: 'NameEn' },
    { field: 'CreatedDate', header: 'CreatedDate' },
    { field: 'Notes', header: 'Notes' },
  ];

  modal = inject(NgbModal);
  toast = inject(ToastService);
  route = inject(ActivatedRoute);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  loadingService = inject(LoadingService);
  translate = inject(TranslateService);
  offcanvasService = inject(NgbOffcanvas);
  tableService = inject(CustomTableService);

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.documentTypes),
        tap((res) => {
          if (res.IsSuccess) {
            this.documentTypes = res.Obj.doc;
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
        this.documentTypes[0] || ['NameAr', 'NameEn', 'CreatedDate', 'Notes'],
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

  getDocumentTypes(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService.get(`${docTypesApi}/GetDocTypesService`).pipe(
        tap(async (res) => {
          if (res.IsSuccess) {
            this.documentTypes = res.Obj.doc;
            await this.InitTable();
            this.loadingService.stop();
          }
        })
      )
    );
  }

  openCountryDrawer(documentType?: any): void {
    const offCanvasRef = this.offcanvasService.open(AddDocumentTypeComponent, {
      position: this.translate.currentLang == 'ar' ? 'start' : 'end',
      scroll: true,
      panelClass: 'w-100 w-md-75 w-lg-50',
    });
    offCanvasRef.componentInstance.documentType = documentType;
    offCanvasRef.result.then((result) => {
      if (result) {
        this.getDocumentTypes();
      }
    });
  }

  delete(item: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteDocumentType',
      description: 'areYouSureToDelete',
      name: this.helpers.getTranslatedName(item),
    };
    modalRef.result.then((res) => {
      if (res) {
        this.loadingService.start();
        firstValueFrom(
          this.dataService
            .delete(`${docTypesApi}/DeleteDocTypesService?id=${item.Id}`)
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.loadingService.stop();
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getDocumentTypes();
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
