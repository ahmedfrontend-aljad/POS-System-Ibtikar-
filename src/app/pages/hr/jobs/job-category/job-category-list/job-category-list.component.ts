import { Toast } from '@enums/toast.enum';
import { TableModule } from 'primeng/table';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { ActivatedRoute } from '@angular/router';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { MultiSelectModule } from 'primeng/multiselect';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { LoadingService } from '@services/loading.service';
import { HelpersService } from '@services/helpers.service';
import { firstValueFrom, map, Subscription, tap } from 'rxjs';
import { AddJobCategoryComponent } from '../add-job-category/add-job-category.component';
import { NgbModal, NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { CustomTableService } from '@services/custom-table.service';
import { Component, inject, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { Table } from 'primeng/table'; // Import Table for ViewChild
import { apiUrl } from '@constants/api.constant';
import { CommonModule } from '@angular/common';

@Component({
  standalone: true,
  imports: [
    TableModule,
    FormsModule,
    ButtonModule,
    TranslateModule,
    MultiSelectModule,
    FormatValuePipe,
    CommonModule
  ],
  selector: 'app-job-category-list',
  templateUrl: './job-category-list.component.html',
})
export class JobCategoriesListComponent implements OnInit, OnDestroy {
  jobCategories: any[] = [];
  statusData: any[] = [
    { id: 1, name: 'Active' },
    { id: 2, name: 'Inactive' },
  ]; // Replace with API call if needed
  changedColumns: any;
  allColumns: any[] = [];
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  tableStorage = 'job-categories-list-table';
  defaultStorage = 'job-categories-list-default-selected';
  defaultSelected: any[] = [
    { field: 'NameAr', header: 'JobCatNameAr' },
    { field: 'NameEn', header: 'JobCatNameEn' },
    { field: 'CreatedDate', header: 'CreatedDate' },
    { field: 'StatusId', header: 'SelectStatus' },
    { field: 'notes', header: 'Notes' },
  ];

  @ViewChild('dt') dt!: Table; // Declare dt as a ViewChild for the PrimeNG table

  modal = inject(NgbModal);
  toast = inject(ToastService);
  route = inject(ActivatedRoute);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  loadingService = inject(LoadingService);
  tableService = inject(CustomTableService);
  translate = inject(TranslateService);
  offcanvasService = inject(NgbOffcanvas);

  async ngOnInit() {
    this.getJobCategories()
    await this.initTable();
  }

  async initTable() {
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
        this.jobCategories[0] || ['NameAr', 'NameEn', 'CreatedDate', 'StatusId', 'notes'],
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

  getStatus(statusId: number): any {
    return this.statusData.find((status) => status.id === statusId); // Fixed: Replaced statusTableService with statusId
  }

  onSearch(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.dt.filterGlobal(input.value, 'contains');
  }

  getJobCategories(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService.get(`${apiUrl}/XtraAndPOS_JobCategory/GetJobCategoryService`).pipe(
        tap(async (res) => {
          if (res.IsSuccess) {
            this.jobCategories = res.Obj.jobCat;
            this.loadingService.stop();
            await this.initTable();
          }
        })
      )
    );
  }

  openJobCategoryDrawer(jobCategory?: any): void {
    const offCanvasRef = this.offcanvasService.open(AddJobCategoryComponent, {
      position: this.translate.currentLang === 'ar' ? 'start' : 'end',
      scroll: true,
      panelClass: 'w-100 w-md-75 w-lg-50',
    });
    offCanvasRef.componentInstance.jobCategory = jobCategory;
    offCanvasRef.result.then(async (result) => {
      if (result) {
        this.getJobCategories();
      }
    });
  }

  delete(item: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteJobCategory',
      description: 'areYouSureToDelete',
      name: this.helpers.getTranslatedName(item),
    };
    modalRef.result.then((res) => {
      if (res) {
        this.loadingService.start();
        firstValueFrom(
          this.dataService
            .delete(`${apiUrl}/XtraAndPOS_JobCategory/DeleteJobCategoryService?id=${item.Id}`)
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.loadingService.stop();
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getJobCategories();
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