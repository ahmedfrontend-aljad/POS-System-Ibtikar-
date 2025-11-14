import {
  Component,
  inject,
  OnDestroy,
  OnInit,
  signal,
  WritableSignal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { contracts } from '@constants/api.constant';
import { Toast } from '@enums/toast.enum';
import { NgbModal, NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { CustomTableService } from '@services/custom-table.service';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { ToastService } from '@services/toast-service';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { PaginatorModule, PaginatorState } from 'primeng/paginator';
import { TableModule } from 'primeng/table';
import { firstValueFrom, Subscription, tap } from 'rxjs';
import { ContractsDetailsComponent } from '../contracts-details/contracts-details.component';

export interface IPagination {
  PageNumber?: number;
  PageSize?: number;
  TotalCount: number;
}

@Component({
  selector: 'app-contracts-list',
  standalone: true,
  styles: `
    :host ::ng-deep .p-datatable-tbody > tr > td {
      justify-content: center !important;
    }
  `,
  imports: [
    TranslateModule,
    FormatValuePipe,
    TableModule,
    ButtonModule,
    MultiSelectModule,
    FormsModule,
    RouterLink,
    PaginatorModule,
  ],
  templateUrl: './contracts-list.component.html',
})
export class ContractsListComponent implements OnInit, OnDestroy {
  private readonly _LoadingService = inject(LoadingService);
  private readonly _DataService = inject(DataService);
  readonly _CustomTableService = inject(CustomTableService);
  private readonly _TranslateService = inject(TranslateService);
  private readonly _NgbOffcanvas = inject(NgbOffcanvas);
  private readonly _NgbModal = inject(NgbModal);
  readonly _HelpersService = inject(HelpersService);
  private readonly _ToastService = inject(ToastService);
  private readonly _Router = inject(Router);

  allcontracts: WritableSignal<any[]> = signal([]);
  allColumns: any[] = [];
  changedColumns: any;
  _selectedColumns: any[] = [];
  _Subscription: Subscription[] = [];
  selectedFile?: File;
  iscontractCrmPage: boolean;
  defaultStorage = 'contracts-list-default-selected';

  pagination: IPagination = {
    PageNumber: 1,
    PageSize: 10,
    TotalCount: 0,
  };

  defaultSelected: any[] = [
    { field: 'NameAr', header: 'NameAr' },
    { field: 'NameEn', header: 'NameEn' },
    { field: 'CreatedDate', header: 'CreatedDate' },
    { field: 'Notes', header: 'Notes' },
  ];

  async ngOnInit() {
    this.iscontractCrmPage = this._Router.url.includes('add-contract');
    await this.getContracts();
  }

  async InitTable() {
    await this.initTableColumns();
    this._Subscription.push(
      this._TranslateService.onLangChange.subscribe(async () => {
        await this.initTableColumns();
      })
    );
  }

  async initTableColumns() {
    const contractColumns = this.allcontracts().length
      ? Object.keys(this.allcontracts()[0])
      : this.defaultSelected.map((col) => col.field);

    [this.allColumns, this.changedColumns, this._selectedColumns] =
      await this._CustomTableService.initTableColumns(
        contractColumns,
        this.defaultSelected,
        this.defaultStorage,
        this._selectedColumns
      );
  }

  changeInHideShow(ev: any): void {
    this._selectedColumns = this._CustomTableService.hideShowColumns(
      ev,
      this._selectedColumns,
      this.defaultStorage,
      'contracts-list-table'
    );
  }

  columnsReorder(ev: any): void {
    this._selectedColumns = ev.columns;
    this._CustomTableService.helpers.setItemToLocalStorage(
      this.defaultStorage,
      ev.columns
    );
  }

  getContracts(): void {
    this._LoadingService.start();

    const payload = {
      pageNumber: this.pagination.PageNumber,
      pageSize: this.pagination.PageSize,
      searchValue: '',
      clientId: null,
    };

    firstValueFrom(
      this._DataService.post(`${contracts}/GetPagedContractData`, payload).pipe(
        tap(async (res: any) => {
          if (res.IsSuccess) {
            this.allcontracts.set(res.Obj.PagedResult || []);
            this.pagination.TotalCount = res.Obj.TotalCount;
            this._LoadingService.stop();

            if (this.allColumns.length === 0) {
              await this.InitTable();
            }
          }
        })
      )
    ).catch((err) => {
      console.error('Failed to fetch contracts:', err);
      this._LoadingService.stop();
    });
  }

  onPageChange(event: PaginatorState): void {
    this.pagination.PageNumber = event.page! + 1;
    this.pagination.PageSize = event.rows;
    this.getContracts();
  }

  delete(contract: any): void {
    const modalRef = this._NgbModal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteFloor',
      description: 'areYouSureToDelete',
      name: this._HelpersService.getTranslatedName(contract),
    };
    modalRef.result.then((res) => {
      if (res) {
        this._LoadingService.start();
        firstValueFrom(
          this._DataService
            .delete(`${contracts}/DeleteContract?id=${contract.Id}`)
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this._LoadingService.stop();
                  this._ToastService.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  if (
                    this.allcontracts().length === 1 &&
                    this.pagination.PageNumber! > 1
                  ) {
                    this.pagination.PageNumber =
                      this.pagination.PageNumber! - 1;
                  }
                  this.getContracts();
                }
              })
            )
        );
      }
    });
  }

  selectedContract: any = null;
  getContractDetailsById(Id: number) {
    firstValueFrom(
      this._DataService.get(`${contracts}/GetContractById?id=${Id}`).pipe(
        tap((res) => {
          this.selectedContract = res.Obj;
          const offCanvasRef = this._NgbOffcanvas.open(
            ContractsDetailsComponent,
            {
              position:
                this._TranslateService.currentLang === 'ar' ? 'start' : 'end',
              scroll: true,
              panelClass: 'w-50 ',
            }
          );
          offCanvasRef.componentInstance.contract = res.Obj;
        })
      )
    );
  }

  openContractDrawer(id: any) {
    console.log(id);
  }

  onFileSelected(event: any) {
    this.selectedFile = event.target.files[0];
    if (this.selectedFile) {
      const formData = new FormData();
      formData.append('file', this.selectedFile);

      this._DataService
        .post(`${contracts}/UploadContractFromExcel`, formData)
        .subscribe({
          next: (res) => {
            console.log('تم رفع الملف:', res);
            this.pagination.PageNumber = 1;
            this.getContracts();
          },
          error: (err) => {
            console.error('خطأ في رفع الملف:', err);
          },
        });
    }
  }

  onPageChangeCustom(page: number): void {
    this.pagination.PageNumber = page;
    this.getContracts();
  }

  ngOnDestroy(): void {
    this._Subscription.forEach((sub) => sub.unsubscribe());
  }
}
