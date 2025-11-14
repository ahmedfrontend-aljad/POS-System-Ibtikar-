import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';
import { clientsServicesMeeting } from '@constants/api.constant';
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
import { firstValueFrom, map, Subscription } from 'rxjs';
import { AddClientMeetingsComponent } from '../add-client-meetings/add-client-meetings.component';

@Component({
  selector: 'app-client-meetings-list',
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
  templateUrl: './client-meetings-list.component.html',
})
export class ClientMeetingsListComponent {
  pageNo = 1;
  newClientsMeetings: any[] = [];
  changedColumns: any;
  displayedMeetings: any[] = [];
  pageSize = PAGE_SIZE;
  pagination: IPagination;
  searchControl = new FormControl();
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  tableStorage = 'clients-meetings-table';
  defaultStorage = 'clients-meetings-default-selected';

  defaultSelected: any[] = [
    { field: 'Title', header: 'clientsMeetingsTitle' },
    { field: 'FromDate', header: 'fromDate' },
    { field: 'ToDate', header: 'toDate' },
    { field: 'ClientName', header: 'clientName' },
    { field: 'CityName', header: 'city' },
    { field: 'HostName', header: 'emplyeename' },
  ];

  allColumns = [
    { field: 'Title', header: 'clientsMeetingsTitle' },
    { field: 'Location', header: 'location' },
    { field: 'FromDate', header: 'fromDate' },
    { field: 'ToDate', header: 'toDate' },
    { field: 'CreatedBy', header: 'createdBy' },
    { field: 'AllDay', header: 'clientsMeetingsallDay' },
    { field: 'ClientName', header: 'clientName' },
    { field: 'CityName', header: 'city' },
    { field: 'HostName', header: 'emplyeename' },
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

  clientsList: any[] = [];
  citiesList: any[] = [];
  hostsList: any[] = [];

  async ngOnInit() {
    localStorage.removeItem(this.defaultStorage);
    localStorage.removeItem(this.tableStorage);
    this.initTable();

    const initData: any = await firstValueFrom(
      this._HttpClient.get(`${clientsServicesMeeting}/ClientMeetingInit`)
    );

    this.clientsList = initData.Obj.clients || [];
    this.citiesList = initData.Obj.cities || [];
    this.hostsList = initData.Obj.hosts || [];

    const meetingsData: any = await firstValueFrom(
      this._ActivatedRoute.data.pipe(map((res: any) => res.clientsMeetings))
    );

    if (meetingsData?.IsSuccess) {
      this.setData(meetingsData.Obj);
    }

    this.searchControl.valueChanges.subscribe((value) => {
      this.filterMeetings(value);
    });
  }

  async initTable() {
    await this.initTableColumns();
    this.subs.push(
      this._TranslateService.onLangChange.subscribe(async () => {
        await this.initTableColumns();
      })
    );
  }

  async initTableColumns() {
    [this.allColumns, this.changedColumns, this._selectedColumns] =
      await this._CustomTableService.initTableColumns(
        this.newClientsMeetings?.length
          ? this.newClientsMeetings[0]
          : this.defaultSelected.map((col) => col.field),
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
      this.tableStorage
    );
  }

  columnsReorder(ev: any): void {
    this._selectedColumns = ev.columns;
    this._HelpersService.setItemToLocalStorage(this.defaultStorage, ev.columns);
  }

  async delete(item: any): Promise<void> {
    const modalRef = this._NgbModal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteMeeting',
      description: 'areYouSureToDelete',
      name: this._HelpersService.getTranslatedName(item),
    };

    try {
      const res = await modalRef.result;
      if (res) {
        this._NgxSpinnerService.show();

        const response = await firstValueFrom(
          this._DataService.delete(
            `${clientsServicesMeeting}/DeleteClientMeeting?id=${item.Id}`
          )
        );

        this._NgxSpinnerService.hide();

        if (response?.IsSuccess) {
          this._ToastService.show(Toast.deleted, {
            classname: Toast.success,
          });

          this.newClientsMeetings = this.newClientsMeetings.filter(
            (meeting: any) => meeting.Id !== item.Id
          );

          this.pagination = { TotalCount: this.newClientsMeetings.length };

          const maxPage = Math.ceil(
            this.newClientsMeetings.length / this.pageSize
          );
          if (this.pageNo > maxPage && maxPage > 0) {
            this.pageNo = maxPage;
          }

          this.updateDisplayedData();
        }
      }
    } catch (err) {
      this._NgxSpinnerService.hide();
      this._ToastService.show('Delete failed', { classname: Toast.error });
    }
  }

  updateDisplayedData(): void {
    const startIndex = (this.pageNo - 1) * this.pageSize;
    const endIndex = startIndex + this.pageSize;
    this.displayedMeetings = this.newClientsMeetings.slice(
      startIndex,
      endIndex
    );
  }

  setData(res: any) {
    this.newClientsMeetings =
      res?.map((m: any) => {
        const client = this.clientsList.find((c) => c.Id === m.ClientId);
        const host = this.hostsList.find((h) => h.Id === m.HostId);
        const city = this.citiesList.find((ct) => ct.Id === m.CityId);

        return {
          ...m,
          ClientName: client ? client.NameAr : '—',
          HostName: host ? host.FullName || host.NameAr : '—',
          CityName: city ? city.NameAr : '—',
        };
      }) || [];

    this.pagination = { TotalCount: this.newClientsMeetings.length };
    this.updateDisplayedData();
  }

  page(event: number) {
    this.pageNo = event;
    this.updateDisplayedData();
  }

  openDrawer(
    clientMeeting?: any,
    clientIdFromPage?: number,
    clientNameFromPage?: string
  ): void {
    document.body.style.overflow = 'hidden';

    const offCanvasRef = this._NgbOffcanvas.open(AddClientMeetingsComponent, {
      position: this._TranslateService.currentLang === 'ar' ? 'start' : 'end',
      scroll: true,
      panelClass: 'w-100 w-md-75 w-lg-50',
      backdrop: true,
    });

    if (clientMeeting) {
      offCanvasRef.componentInstance.clientMeeting = clientMeeting;
    }

    if (clientIdFromPage) {
      offCanvasRef.componentInstance.clientIdFromClientPage = clientIdFromPage;
      offCanvasRef.componentInstance.clientNameFromClientPage =
        clientNameFromPage || '';
    }

    offCanvasRef.closed.subscribe(() => {
      document.body.style.overflow = 'auto';
    });

    offCanvasRef.dismissed.subscribe(() => {
      document.body.style.overflow = 'auto';
    });

    offCanvasRef.result
      .then(async (result) => {
        if (result) {
          this._NgxSpinnerService.show();

          try {
            const refreshResponse = await firstValueFrom(
              this._DataService.get(
                `${clientsServicesMeeting}/GetClientMeetings`
              )
            );

            this._NgxSpinnerService.hide();

            if (refreshResponse?.IsSuccess) {
              this.setData(refreshResponse.Obj);
              setTimeout(() => {
                this._ChangeDetectorRef.detectChanges();
              }, 0);
            }
          } catch (error) {
            console.error('Error refreshing data:', error);
            this._NgxSpinnerService.hide();
          }
        }
      })
      .catch(() => {
        this._NgxSpinnerService.hide();
      });
  }

  filterMeetings(searchValue: string): void {
    if (!searchValue) {
      this.updateDisplayedData();
      return;
    }

    const lowerSearch = searchValue.toLowerCase();

    this.displayedMeetings = this.newClientsMeetings.filter((meeting) =>
      Object.values(meeting).some((val: any) =>
        String(val).toLowerCase().includes(lowerSearch)
      )
    );
  }
}
