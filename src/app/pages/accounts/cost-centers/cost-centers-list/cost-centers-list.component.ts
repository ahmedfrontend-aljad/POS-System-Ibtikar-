import {
  NgbModal,
  NgbOffcanvas,
  NgbPaginationModule,
} from '@ng-bootstrap/ng-bootstrap';
import { Toast } from '@enums/toast.enum';
import { TableModule } from 'primeng/table';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { IPagination } from '@models/IPagination.model';
import { MultiSelectModule } from 'primeng/multiselect';
import { PAGE_SIZE } from '@constants/general.constant';
import { costCentersApi } from '@constants/api.constant';
import { HelpersService } from '@services/helpers.service';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { LoadingService } from '@services/loading.service';
import { firstValueFrom, map, Subscription, tap } from 'rxjs';
import { CustomTableService } from '@services/custom-table.service';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { AddCostCenterComponent } from '../add-cost-center/add-cost-center.component';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { CostCentersTreeComponent } from '../cost-centers-tree/cost-centers-tree.component';
import { NgxSpinnerService } from 'ngx-spinner';

@Component({
  standalone: true,
  imports: [
    TableModule,
    FormsModule,
    ButtonModule,
    CommonModule,
    FormatValuePipe,
    TranslateModule,
    MultiSelectModule,
    NgbPaginationModule,
  ],
  selector: 'app-cost-centers-list',
  templateUrl: './cost-centers-list.component.html',
})
export class CostCentersListComponent implements OnInit, OnDestroy {
  pageNo = 1;
  costCenters: any;
  costCentersForTree: any[];
  changedColumns: any;
  pageSize = PAGE_SIZE;
  allColumns: any[] = [];
  pagination: IPagination;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  tableStorage = 'cost-centers-table';
  defaultStorage = 'cost-centers-default-selected';
  defaultSelected: any[] = [
    { field: 'NameAr', header: 'NameAr' },
    { field: 'NameEn', header: 'NameEn' },
    { field: 'CreatedDate', header: 'CreatedDate' },
    { field: 'CardCode', header: 'code' },
    { field: 'Notes', header: 'Notes' },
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
  spinner = inject(NgxSpinnerService);

  async ngOnInit() {
    this.getPageInit();
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.costCenters),
        tap((res) => {
          if (res?.IsSuccess) {
            this.setData(res.Obj);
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

  getPageInit(): void {
    this.spinner.show();
    firstValueFrom(
      this.dataService.get(`${costCentersApi}/CostCenterInite`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.costCentersForTree = res.Obj.groupsTree;
            this.spinner.hide();
          }
        })
      )
    );
  }

  async initTableColumns() {
    [this.allColumns, this.changedColumns, this._selectedColumns] =
      await this.tableService.initTableColumns(
        this.costCenters[0] || this.defaultSelected.map((obj) => obj.field),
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

  openDrawer(costCenter?: any): void {
    const offCanvasRef = this.offcanvasService.open(AddCostCenterComponent, {
      position: this.translate.currentLang == 'ar' ? 'start' : 'end',
      scroll: true,
      panelClass: 'w-100 w-md-75 w-lg-50',
    });
    offCanvasRef.componentInstance.costCenter = costCenter;
    offCanvasRef.result.then((result) => {
      if (result) {
        this.getCostCenters();
        this.getPageInit();
      }
    });
  }

  delete(item: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteCostCenter',
      description: 'areYouSureToDelete',
      name: this.helpers.getTranslatedName(item),
    };
    modalRef.result.then((res) => {
      if (res) {
        this.loadingService.start();
        firstValueFrom(
          this.dataService
            .delete(`${costCentersApi}/DeleteCostCenter?id=${item.Id}`)
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.loadingService.stop();
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getCostCenters();
                  this.getPageInit();
                }
              })
            )
        );
      }
    });
  }

  setData(res: any) {
    this.costCenters = res.list;
    this.pagination = {
      TotalCount: res.totalCount,
    };
  }

  page(ev: any): void {
    this.pageNo = ev;
    this.getCostCenters();
  }

  getCostCenters(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService
        .post(`${costCentersApi}/GetCostCenterPagedList`, null, {
          params: {
            pageNumber: this.pageNo,
            pageSize: PAGE_SIZE,
          },
        })
        .pipe(
          tap(async (res) => {
            if (res?.IsSuccess) {
              this.loadingService.stop();
              this.setData(res.Obj);
              await this.InitTable();
            }
          })
        )
    );
  }

  openCostCenterTree(): void {
    const modalRef = this.modal.open(CostCentersTreeComponent, {
      scrollable: true,
      animation: true,
      size: 'lg',
    });
    modalRef.componentInstance.accountsTree = this.transformTreeData(
      this.costCentersForTree
    );
  }

  transformTreeData(costCentersTree: any[]): any[] {
    return costCentersTree?.map((item) => {
      const hasChildren =
        Array.isArray(item?.Children) && item?.Children.length > 0;
      return {
        label: item?.Code ? `${item?.NameAr} - ${item?.Code}` : item?.NameAr,
        expandedIcon: hasChildren
          ? 'pi pi-sitemap fs-2  text-warning'
          : 'pi pi-briefcase text-success fs-3',
        collapsedIcon: hasChildren
          ? 'pi pi-sitemap fs-2 text-warning'
          : 'pi pi-briefcase text-success fs-3',
        children: hasChildren ? this.transformTreeData(item?.Children) : [],
      };
    });
  }

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe());
  }
}
