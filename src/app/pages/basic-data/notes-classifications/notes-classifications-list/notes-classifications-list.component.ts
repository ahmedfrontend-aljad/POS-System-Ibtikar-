import { CommonModule } from '@angular/common';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { PAGE_SIZE } from '@constants/general.constant';
import { IPagination } from '@models/IPagination.model';
import {
  NgbModal,
  NgbOffcanvas,
  NgbPaginationModule,
} from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { TableService } from '@services/table.service';
import { ToastService } from '@services/toast-service';
import { NgxSpinnerService } from 'ngx-spinner';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { TableModule } from 'primeng/table';
import { firstValueFrom, map, Subscription, tap } from 'rxjs';
import { AddNotesClassificationComponent } from '../add-notes-classification/add-notes-classification.component';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { notesClassificationsApi } from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';

@Component({
  selector: 'app-notes-classifications-list',
  standalone: true,
  imports: [
    TranslateModule,
    TableModule,
    ButtonModule,
    MultiSelectModule,
    FormsModule,
    FormatValuePipe,
    CommonModule,
    NgbPaginationModule,
  ],
  templateUrl: './notes-classifications-list.component.html',
})
export class NotesClassificationsListComponent implements OnInit, OnDestroy {
  _selectedColumns: any[] = [];
  subs: Subscription[] = [];
  pagination: IPagination;
  allColumns: any[] = [];
  defaultStorage = 'notes-classifications-default-selected';
  tableStorage = 'notes-classifications-table';
  changedColumns: any;
  notesClassifications: any;
  pageNo = 1;
  pageSize = PAGE_SIZE;
  defaultSelected: any[] = [
    { field: 'NameAr', header: 'NameAr' },
    { field: 'NameEn', header: 'NameEn' },
    { field: 'BranchName', header: 'BranchName' },
  ];

  translate = inject(TranslateService);
  helpers = inject(HelpersService);
  tableService = inject(TableService);
  dataService = inject(DataService);
  route = inject(ActivatedRoute);
  spinner = inject(NgxSpinnerService);
  toast = inject(ToastService);
  modal = inject(NgbModal);
  offcanvasService = inject(NgbOffcanvas);

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.notesClassifications),
        tap((res) => {
          if (res?.IsSuccess) {
            this.notesClassifications = res.Obj;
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
    this.allColumns = this.tableService.tableColumns(
      this.notesClassifications[0],
      this.defaultSelected
    );
    [this.changedColumns, this._selectedColumns] =
      await this.tableService.storageFn(
        this.defaultSelected,
        this.defaultStorage,
        this._selectedColumns
      );
  }

  changeInHideShow(ev: any): void {
    this._selectedColumns = ev.value;
    this.helpers.setItemToLocalStorage(
      this.defaultStorage,
      this._selectedColumns
    );
    if (this.helpers.checkItemFromLocalStorage(this.tableStorage)) {
      let ts = this.helpers.getItemFromLocalStorage(this.tableStorage);
      let tsIndex: any = ts?.columnOrder.findIndex(
        (el: any) => el === ev.itemValue.field
      );
      if (tsIndex >= 0) {
        ts.columnOrder.splice(tsIndex, 1);
      } else {
        ts.columnOrder.push(ev.itemValue.field);
      }
      this.helpers.setItemToLocalStorage(this.tableStorage, ts);
    }
  }

  openDrawer(notesClassification?: any): void {
    const offCanvasRef = this.offcanvasService.open(
      AddNotesClassificationComponent,
      {
        position: this.translate.currentLang == 'ar' ? 'start' : 'end',
        scroll: true,
        panelClass: 'w-100 w-md-75 w-lg-50',
      }
    );
    offCanvasRef.componentInstance.notesClassification = notesClassification;
    offCanvasRef.result.then((result) => {
      if (result) {
        this.getNotesClassifications();
      }
    });
  }

  delete(item: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteClassification',
      description: 'areYouSureToDelete',
      name: this.helpers.getTranslatedName(item),
    };
    modalRef.result.then((res) => {
      if (res) {
        this.spinner.show();
        firstValueFrom(
          this.dataService
            .delete(
              `${notesClassificationsApi}/DeleteInvoiceNotes?Id=${item.Id}`
            )
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.spinner.hide();
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getNotesClassifications();
                }
              })
            )
        );
      }
    });
  }

  getNotesClassifications(): void {
    firstValueFrom(
      this.dataService
        .get(`${notesClassificationsApi}/GetAllInvoiceNotes`)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              this.notesClassifications = res.Obj;
            }
          })
        )
    );
  }

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe());
  }
}
