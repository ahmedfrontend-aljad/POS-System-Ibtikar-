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
import { AddJobsComponent } from '../add-jobs/add-jobs.component';
import { NgbModal, NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { CustomTableService } from '@services/custom-table.service';
import { Component, inject, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { Table } from 'primeng/table';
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
    CommonModule,
  ],
  selector: 'app-jobs-list',
  templateUrl: './jobs-list.component.html',
})
export class JobsListComponent implements OnInit, OnDestroy {
  jobs: any[] = [];
  statusData: any[] = [
    { id: 1, name: 'Active' },
    { id: 2, name: 'Inactive' },
  ];
  branchData: any[] = [];
  jobCatData: any[] = [];
  orgStructuresData: any[] = [];
  jobDifNames: string[] = [];
  changedColumns: any;
  allColumns: any[] = [];
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  tableStorage = 'jobs-list-table';
  defaultStorage = 'jobs-list-default-selected';
  defaultSelected: any[] = [
    { field: 'Id', header: 'JobId' },
    { field: 'SNO', header: 'SNO' },
    { field: 'CreatedDate', header: 'CreatedDate' },
    { field: 'NameAr', header: 'JobNameNameAr' },
    { field: 'NameEn', header: 'JobNameNameEn' },
    { field: 'MaxJobsNo', header: 'MaxJobsNo' },
    { field: 'Notes', header: 'Notes' },
    { field: 'JobCategoryId', header: 'SelectJobCategory' },
    { field: 'StatusId', header: 'SelectStatus' },
  ];

  @ViewChild('dt') dt!: Table;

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
    this.getJobs();
    this.getBranches();
    this.getJobCategories();
    this.getOrgStructures();
    this.getOrgStructLevels();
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
    const baseFields = ['Id', 'SNO', 'BranchId', 'CreatedDate', 'NameAr', 'NameEn', 'MaxJobsNo', 'Notes', 'JobCategoryId', 'StatusId'];
    const levelFields = this.jobDifNames.map((_, i) => `Level${i + 1}Id`);
    const fields = [...baseFields, ...levelFields];
    [this.allColumns, this.changedColumns, this._selectedColumns] =
      await this.tableService.initTableColumns(
        this.jobs[0] || fields,
        [...this.defaultSelected, ...this.jobDifNames.map((name, i) => ({ field: `Level${i + 1}Id`, header: name }))],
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
    return this.statusData.find((status) => status.id === statusId);
  }

  getBranch(branchId: number): any {
    return this.branchData.find((branch) => branch.Id === branchId);
  }

  getJobCategory(jobCategoryId: number): any {
    return this.jobCatData.find((jobCat) => jobCat.Id === jobCategoryId);
  }

  getLevelName(levelId: number): any {
    return this.orgStructuresData.find((org) => org.Id === levelId);
  }

  onSearch(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.dt.filterGlobal(input.value, 'contains');
  }

  getJobs(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService.get(`${apiUrl}/XtraAndPOS_JobDifinition/GetJobDifinitionService`).pipe(
        tap((res) => {
          if (res.IsSuccess) {
            this.jobs = res.Obj.jobDif;
            this.loadingService.stop();
          }
        })
      )
    );
  }

  getBranches(): void {
    firstValueFrom(
      this.dataService.get(`${apiUrl}/Branch/GetAllForDropDown`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.branchData = res;
          }
        })
      )
    );
  }

  getJobCategories(): void {
    firstValueFrom(
      this.dataService.get(`${apiUrl}/XtraAndPOS_JobCategory/GetJobCategoryService`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.jobCatData = res.Obj.jobCat;
          }
        })
      )
    );
  }

  getOrgStructures(): void {
    firstValueFrom(
      this.dataService.get(`${apiUrl}/XtraAndPOS_OrgStructures/GetOrgStructuresService`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.orgStructuresData = res.Obj.orgStructures;
          }
        })
      )
    );
  }

  getOrgStructLevels(): void {
    firstValueFrom(
      this.dataService.get(`${apiUrl}/XtraAndPOS_JobDifinition/GetOrgStructLevelsService?branchId=1`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.jobDifNames = res.Obj.map((item: any) => item.LevelName);
          }
        })
      )
    );
  }

  openJobDrawer(job?: any): void {
    const offCanvasRef = this.offcanvasService.open(AddJobsComponent, {
      position: this.translate.currentLang === 'ar' ? 'start' : 'end',
      scroll: true,
      panelClass: 'w-100 w-md-75 w-lg-50',
    });
    offCanvasRef.componentInstance.job = job;
    offCanvasRef.result.then(async (result) => {
      if (result) {
        this.getJobs();
      }
    });
  }

  delete(item: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteJob',
      description: 'areYouSureToDelete',
      name: this.helpers.getTranslatedName(item),
    };
    modalRef.result.then((res) => {
      if (res) {
        this.loadingService.start();
        firstValueFrom(
          this.dataService
            .delete(`${apiUrl}/XtraAndPOS_JobDifinition/DeleteJobDifinitionService?id=${item.Id}`)
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.loadingService.stop();
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getJobs();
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