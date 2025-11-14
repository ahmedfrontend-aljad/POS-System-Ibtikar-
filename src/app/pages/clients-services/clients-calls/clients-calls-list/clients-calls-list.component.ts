import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ChangeDetectorRef, Component, inject, OnInit } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { clientsServicesCalls } from '@constants/api.constant';
import { PAGE_SIZE } from '@constants/general.constant';
import { Toast } from '@enums/toast.enum';
import { IPagination } from '@models/IPagination.model';
import {
  NgbModal,
  NgbOffcanvas,
  NgbPaginationModule,
} from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { CustomTableService } from '@services/custom-table.service';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { ToastService } from '@services/toast-service';
import { InlineSVGModule } from 'ng-inline-svg-2';
import { NgxSpinnerService } from 'ngx-spinner';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { TableModule } from 'primeng/table';
import { firstValueFrom, Subscription } from 'rxjs';
import { AddClientsCallsComponent } from '../add-clients-calls/add-clients-calls.component';

@Component({
  selector: 'app-clients-calls-list',
  standalone: true,
  imports: [
    TableModule,
    FormsModule,
    ButtonModule,
    CommonModule,
    TranslateModule,
    FormatValuePipe,
    MultiSelectModule,
    NgbPaginationModule,
    InlineSVGModule,
    ReactiveFormsModule,
    RouterModule,
  ],
  templateUrl: './clients-calls-list.component.html',
} )
export class ClientsCallsListComponent implements OnInit {
  pageNo = 1;
  newClientsCalls: any[] = [];
  changedColumns: any;
  displayedCalls: any[] = [];
  pageSize = PAGE_SIZE;
  pagination: IPagination;
  searchControl = new FormControl();
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  tableStorage = 'clients-calls-table';
  defaultStorage = 'clients-calls-default-selected';

  defaultSelected: any[] = [
    { field: 'ClientName', header: 'clientName' },
    { field: 'CallStartTime', header: 'callStartTime' },
    { field: 'Notes', header: 'notes' },
    { field: 'CreatedBy', header: 'createdBy' },
    { field: 'CreatedDate', header: 'CreatedDate' },
  ];

  private readonly _NgbModal = inject(NgbModal);
  private readonly _ToastService = inject(ToastService);
  private readonly _ActivatedRoute = inject(ActivatedRoute);
  readonly _HelpersService = inject(HelpersService);
  private readonly _DataService = inject(DataService);
  private readonly _NgxSpinnerService = inject(NgxSpinnerService);
  private readonly _TranslateService = inject(TranslateService);
  private readonly _NgbOffcanvas = inject(NgbOffcanvas);
  readonly _CustomTableService = inject(CustomTableService);
  private readonly _ChangeDetectorRef = inject(ChangeDetectorRef);
  private readonly _HttpClient = inject(HttpClient);
  private readonly _Router = inject(Router);

  clientsList: any[] = [];
  users: any[] = [];
  allColumns: any[] = [];

  ngOnInit(): void {
    this.loadInitialAndThenFetchCalls();
    this.searchControl.valueChanges.subscribe((value) => {
      this.filterMeetings(value);
    });
  }

  async loadInitialAndThenFetchCalls(): Promise<void> {
    this._NgxSpinnerService.show();
    try {
      const initData: any = await firstValueFrom(
        this._HttpClient.get(`${clientsServicesCalls}/ClientCallingInit`)
      );
      if (initData?.IsSuccess && initData?.Obj) {
        this.clientsList = initData.Obj.clients || [];
        this.users = initData.Obj.users || [];
      } else {
        throw new Error('Failed to load initial client data.');
      }
      await this.initTable();
      await this.fetchCallsData();
    } catch (error) {
      console.error('An error occurred during the loading sequence:', error);
      this._ToastService.show('Failed to load page data', { classname: Toast.error });
    } finally {
      this._NgxSpinnerService.hide();
    }
  }

  async fetchCallsData(): Promise<void> {
    const response: any = await firstValueFrom(
      this._DataService.get(`${clientsServicesCalls}/GetClientCallings`)
    );
    if (response?.IsSuccess) {
      this.setData(response.Obj);
    } else {
      this._ToastService.show(response?.Message || 'Failed to fetch calls', { classname: Toast.error });
    }
  }

  async initTable(): Promise<void> {
    this.allColumns = [
        { field: 'ClientName', header: 'clientName' },
        { field: 'userName', header: 'userName' },
        { field: 'CallType', header: 'callType' },
        { field: 'OutgoingCallStatus', header: 'outgoingCallStatus' },
        { field: 'CallStartTime', header: 'callStartTime' },
        { field: 'Notes', header: 'notes' },
        { field: 'CreatedBy', header: 'CreatedBy' },
        { field: 'CreatedDate', header: 'CreatedDate' },
    ];

    await this.initTableColumns();
    this.subs.push(
      this._TranslateService.onLangChange.subscribe(async () => {
        await this.initTableColumns();
      })
    );
  }

  async initTableColumns(): Promise<void> {
    const allFields = this.allColumns.map((col) => col.field);
    [this.allColumns, this.changedColumns, this._selectedColumns] =
      await this._CustomTableService.initTableColumns(
        allFields,
        this.defaultSelected,
        this.defaultStorage,
        this._selectedColumns
      );
    if (!this._selectedColumns?.length) {
      this._selectedColumns = this.defaultSelected;
    }
  }

  setData(res: any): void {
    this.newClientsCalls = res?.map((m: any) => {
      const client = this.clientsList.find((c) => c.Id === m.ClientId);
      const user = this.users.find((us) => us.Id === m.UserId); // تم تصحيحها إلى UserId
      if (!client) {
        console.warn(`Client not found for ClientId: ${m.ClientId}. Call object:`, m);
      }
      return {
        ...m,
        ClientName: client ? client.NameAr : '— (غير موجود)',
        userName: user ? user.NameAr : '—',
      };
    }) || [];
    this.pagination = { TotalCount: this.newClientsCalls.length };
    this.updateDisplayedData();
  }

  updateDisplayedData(): void {
    const startIndex = (this.pageNo - 1) * this.pageSize;
    const endIndex = startIndex + this.pageSize;
    this.displayedCalls = this.newClientsCalls.slice(startIndex, endIndex);
  }

  async openDrawer(clientcall?: any): Promise<void> {
    const offCanvasRef = this._NgbOffcanvas.open(AddClientsCallsComponent, {
      position: this._TranslateService.currentLang === 'ar' ? 'start' : 'end',
      scroll: true,
      panelClass: 'w-100 w-md-75 w-lg-50',
    });
    if (clientcall) {
      offCanvasRef.componentInstance.clientCalls = clientcall;
    }
    try {
      const result = await offCanvasRef.result;
      if (result) {
        this._NgxSpinnerService.show();
        await this.fetchCallsData();
        this._NgxSpinnerService.hide();
      }
    } catch (dismissReason) {
      console.log('Offcanvas dismissed:', dismissReason);
    }
  }

  async delete(item: any): Promise<void> {
    const modalRef = this._NgbModal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteCall',
      description: 'areYouSureToDelete',
      name: this._HelpersService.getTranslatedName(item),
    };
    try {
      const res = await modalRef.result;
      if (res) {
        this._NgxSpinnerService.show();
        const response = await firstValueFrom(
          this._DataService.delete(`${clientsServicesCalls}/DeleteClientCalling?id=${item.Id}`)
        );
        if (response?.IsSuccess) {
          this._ToastService.show(Toast.deleted, { classname: Toast.success });
          await this.fetchCallsData();
        }
        this._NgxSpinnerService.hide();
      }
    } catch (err) {
      this._NgxSpinnerService.hide();
      this._ToastService.show('Delete failed', { classname: Toast.error });
    }
  }

  page(event: number): void {
    this.pageNo = event;
    this.updateDisplayedData();
  }

  filterMeetings(searchValue: string): void {
    if (!searchValue) {
      this.updateDisplayedData();
      return;
    }
    const lowerSearch = searchValue.toLowerCase();
    this.displayedCalls = this.newClientsCalls.filter((call) =>
      Object.values(call).some((val: any) =>
        String(val).toLowerCase().includes(lowerSearch)
      )
    );
  }

  changeInHideShow(ev: any): void {
    this._selectedColumns = this._CustomTableService.hideShowColumns(
      ev,
      this._selectedColumns,
      this.defaultStorage,
      this.tableStorage
    );
  }

  columnsReorder(ev: any): void {
    this._selectedColumns = ev.columns;
    this._HelpersService.setItemToLocalStorage(this.defaultStorage, ev.columns);
  }
}
