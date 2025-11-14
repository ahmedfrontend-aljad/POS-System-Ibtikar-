import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Toast } from '@enums/toast.enum';
import { NgbModal, NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { TableService } from '@services/table.service';
import { ToastService } from '@services/toast-service';
import { NgxSpinnerService } from 'ngx-spinner';
import { firstValueFrom, tap, Subscription } from 'rxjs';
import { fingerPrintApi } from '@constants/api.constant';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormatValuePipe } from 'src/app/shared/pipes/format-value.pipe';
import { CommonModule } from '@angular/common';
import { EbtikarInputComponent } from 'src/app/shared/components/ebtikar-input/ebtikar-input.component';
import { SubmitButtonComponent } from 'src/app/shared/components/submit-button/submit-button.component';
import { PAGE_SIZE } from '@constants/general.constant';
import { PaginatorModule } from 'primeng/paginator';
import { TimeOnlyPipe } from 'src/app/shared/pipes/time-only.pipe';
import { CalendarModule } from "primeng/calendar";

@Component({
  selector: 'app-fingerprint-settings',
  standalone: true,
  imports: [
    TranslateModule,
    TableModule,
    ButtonModule,
    MultiSelectModule,
    FormsModule,
    FormatValuePipe,
    CommonModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    SubmitButtonComponent,
    PaginatorModule,
    TimeOnlyPipe,
    CalendarModule
],
  templateUrl: './fingerprint-settings.component.html',
  styleUrl: './fingerprint-settings.component.scss',
})
export class FingerprintSettingsComponent implements OnInit, OnDestroy {
  fingerPrintData: any[] = [];
  changedColumns: any;
  allColumns: any[] = [];
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  tableStorage = 'fingerprints-list-table';
  defaultStorage = 'fingerprints-list-default-selected';
  defaultSelected: any[] = [
    { field: 'MachineNo', header: 'machineNo' },
    { field: 'EmployeeId', header: 'EmployeeId' },
    { field: 'AttendanceDay', header: 'AttendanceDay' },
    { field: 'AttendanceTime', header: 'attendanceTime' },
    { field: 'LeaveTime', header: 'leaveTime' },
    { field: 'AttendanceMonths', header: 'AttendanceMonths' },
    { field: 'AttendanceYear', header: 'AttendanceYear' },
  ];
  fingerprintForm: FormGroup;
  connected = false;
  activeTab: 'connect' | 'database' = 'connect';
  pageNo = 1;
  pageSize: number = PAGE_SIZE;
  totalRecords: number = 0;
  saveBtn = false;

  fb = inject(FormBuilder);
  route = inject(ActivatedRoute);
  tableService = inject(TableService);
  translate = inject(TranslateService);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  spinner = inject(NgxSpinnerService);
  toast = inject(ToastService);
  offcanvasService = inject(NgbOffcanvas);
  modal = inject(NgbModal);

  initForm(): void {
    this.fingerprintForm = this.fb.group({
      ipAddress: ['', [Validators.required]],
      port: ['', [Validators.required]],
      machineNo: ['', [Validators.required]],
      sendingDate: [null],
    });

    if (localStorage.getItem('fingerPrintIP')) {
      this.fingerprintForm.patchValue({
        ipAddress: localStorage.getItem('fingerPrintIP'),
        port: localStorage.getItem('fingerPrintPort'),
        machineNo: localStorage.getItem('fingerPrintMachineNo'),
      });
    }
  }

  async ngOnInit(): Promise<void> {
    this.initForm();
    await this.initTable();
  }

  setActiveTab(tab: 'connect' | 'database'): void {
    this.activeTab = tab;
    this.fingerPrintData = [];
    this.saveBtn = false;
    this.connected = false;
    this.fingerprintForm.get('sendingDate')?.reset();
  }

  connectToDevice(): void {
    if (this.fingerprintForm.invalid) {
      this.toast.show(Toast.error, { classname: Toast.error, message: 'Please fill all required fields' });
      return;
    }

    this.spinner.show();
    firstValueFrom(
      this.dataService
        .post(`${fingerPrintApi}/ConnectToDevice`, this.fingerprintForm.value)
        .pipe(
          tap((res) => {
            this.spinner.hide();
            if (String(res).includes('Serial')) {
              this.toast.show(Toast.success, { classname: Toast.success, message: 'Connected successfully' });
              this.connected = true;
              localStorage.setItem('fingerPrintIP', this.fingerprintForm.get('ipAddress')?.value);
              localStorage.setItem('fingerPrintPort', this.fingerprintForm.get('port')?.value);
              localStorage.setItem('fingerPrintMachineNo', this.fingerprintForm.get('machineNo')?.value);
              this.getfingerprints(true);
            } else {
              this.toast.show(Toast.error, { classname: Toast.error, message: 'Failed to connect' });
              this.connected = false;
            }
          })
        )
    );
  }

  async initTable(): Promise<void> {
    await this.initTableColumns();
    this.subs.push(
      this.translate.onLangChange.subscribe(async () => {
        await this.initTableColumns();
      })
    );
  }

  async initTableColumns(): Promise<void> {
    this.allColumns = this.tableService.tableColumns(
      this.fingerPrintData?.length
        ? this.fingerPrintData[0]
        : ['MachineNo', 'EmployeeId', 'AttendanceTime', 'LeaveTime'],
      this.defaultSelected
    );
    [this.changedColumns, this._selectedColumns] = await this.tableService.storageFn(
      this.defaultSelected,
      this.defaultStorage,
      this._selectedColumns
    );
  }

  changeInHideShow(ev: any): void {
    this._selectedColumns = ev.value;
    this.helpers.setItemToLocalStorage(this.defaultStorage, this._selectedColumns);
    if (this.helpers.checkItemFromLocalStorage(this.tableStorage)) {
      let ts = this.helpers.getItemFromLocalStorage(this.tableStorage);
      let tsIndex: any = ts?.columnOrder.findIndex((el: any) => el === ev.itemValue.field);
      if (tsIndex >= 0) {
        ts.columnOrder.splice(tsIndex, 1);
      } else {
        ts.columnOrder.push(ev.itemValue.field);
      }
      this.helpers.setItemToLocalStorage(this.tableStorage, ts);
    }
  }

  getfingerprints(fromDevice: boolean = false): void {
    if (this.fingerprintForm.get('machineNo')?.invalid) {
      this.toast.show(Toast.error, { classname: Toast.error, message: 'Machine number is required' });
      return;
    }

    this.spinner.show();
    let params = {
      MachineNo: this.fingerprintForm.get('machineNo')?.value,
      SendingDate: this.helpers.formatDate(this.fingerprintForm.get('sendingDate')?.value),
      dataSource: fromDevice ? 'device' : 'database'
    };

    firstValueFrom(
      this.dataService.get(`${fingerPrintApi}/GetLogData`, { params }).pipe(
        tap((res) => {
          this.spinner.hide();
          if (res.IsSuccess) {
            this.fingerPrintData = res.Obj.attendanceLogs.map((item: any) => ({
              ...item,
              AttendanceTime: item.AttendanceTime ?? '0001-01-01T00:00:00',
              LeaveTime: item.LeaveTime ?? '0001-01-01T00:00:00',
              sleep: (item.AttendanceTime ?? '0001-01-01T00:00:00').trim() === '0001-01-01T00:00:00' &&
                     (item.LeaveTime ?? '0001-01-01T00:00:00').trim() === '0001-01-01T00:00:00',
            }));
            this.saveBtn = this.activeTab === 'connect' && this.connected && !!this.fingerPrintData.length;
          } else {
            this.fingerPrintData = [];
            this.saveBtn = false;
            this.toast.show(Toast.error, { classname: Toast.error, message: res.Message });
          }
        })
      )
    );
  }

  saveData(): void {
    if (!this.fingerPrintData.length) {
      this.toast.show(Toast.error, { classname: Toast.error, message: 'No data to save' });
      return;
    }

    // Ensure no null values are sent to the backend
    const dataToSave = this.fingerPrintData.map(item => ({
      ...item,
      AttendanceTime: item.AttendanceTime ?? '0001-01-01T00:00:00',
      LeaveTime: item.LeaveTime ?? '0001-01-01T00:00:00',
    }));

    this.spinner.show();
    firstValueFrom(
      this.dataService
        .post(`${fingerPrintApi}/SaveData`, dataToSave)
        .pipe(
          tap((res) => {
            this.spinner.hide();
            if (res.IsSuccess) {
              this.toast.show(Toast.success, { classname: Toast.success, message: 'Data saved successfully' });
              this.fingerPrintData = [];
              this.saveBtn = false;
            } else {
              this.toast.show(Toast.error, { classname: Toast.error, message: res.Message });
            }
          })
        )
    );
  }
  openPrintPreview(): void {
    if (!this.fingerPrintData.length) {
      this.toast.show(Toast.error, { classname: Toast.error, message: 'No data to print' });
      return;
    }

    const options: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    };

    const formattedDate = new Date().toLocaleDateString('en-US', options);
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    let htmlContent = `
      <html>
      <head>
        <title>${this.translate.instant("fingerPrintReport")}</title>
        <style>
          body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            margin: 0;
            padding: 20px;
            background-color: #f9fafb;
            color: #333;
          }
          .container {
            background: #ffffff;
            padding: 30px;
            border-radius: 12px;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            max-width: max-content;
            margin: 0 auto;
          }
          h2 {
            color: #1a73e8;
            font-size: 24px;
            font-weight: 600;
            margin-bottom: 20px;
            text-align: center;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 20px;
            background-color: #fff;
            border-radius: 8px;
            overflow: hidden;
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
          }
          th, td {
            padding: 10px;
            text-align: center;
            border: 1px solid #e0e0e0;
            font-size: 13px;
          }
          th {
            background-color: #1a73e8;
            color: #fff;
            font-weight: 600;
            text-transform: uppercase;
            font-size: 14px;
          }
          tr:nth-child(even) {
            background-color: #f8f9fa;
          }
          tr:hover {
            background-color: #f1f3f4;
          }
          .footer {
            margin-top: 30px;
            font-size: 12px;
            color: #666;
            text-align: center;
            border-top: 1px solid #e0e0e0;
            padding-top: 15px;
          }
          @media print {
            body {
              background-color: #fff;
              padding: 0;
            }
            .container {
              box-shadow: none;
              border-radius: 0;
              padding: 10px;
            }
            table {
              box-shadow: none;
            }
            .footer {
              border-top: none;
            }
          }
        </style>
      </head>
      <body>
        <div class="container">
          <h2>${this.translate.instant("fingerPrintReport")}</h2>
          <table>
            <thead>
              <tr>
                ${this.defaultSelected.map(col => `<th>${this.translate.instant(col.header)}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${this.fingerPrintData.map(row => `
                <tr>
                  ${this.defaultSelected.map(col => `<td>${row[col.field] ?? '-'}</td>`).join('')}
                </tr>
              `).join('')}
            </tbody>
          </table>
          <div class="footer">
            ${this.translate.instant('printedOn')}: ${formattedDate}
          </div>
        </div>
        <script>
          window.onload = function() {
            window.print();
          }
        </script>
      </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(htmlContent);
    printWindow.document.close();
  }

  print(): void {
    if (!this.fingerPrintData.length) {
      this.toast.show(Toast.error, { classname: Toast.error, message: 'No data to print' });
      return;
    }

    this.spinner.show();
    let params = {
      MachineNo: this.fingerprintForm.get('machineNo')?.value,
      SendingDate: this.helpers.formatDate(this.fingerprintForm.get('sendingDate')?.value),
    };

    firstValueFrom(
      this.dataService
        .get(`${fingerPrintApi}/FingerPrintReport`, { params })
        .pipe(
          tap((res) => {
            this.spinner.hide();
            if (res?.IsSuccess) {
              this.helpers.getPdfFromBase64(res.Obj.LayoutData, res.Obj?.DisplayName);
            } else {
              this.toast.show(Toast.error, { classname: Toast.error, message: res.Message });
            }
          })
        )
    );
  }

  onPageChange(event: any): void {
    this.pageNo = event.page + 1;
    this.pageSize = event.rows;
    this.getfingerprints(this.activeTab === 'connect' && this.connected);
  }

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe());
  }
}