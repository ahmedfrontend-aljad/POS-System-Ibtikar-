import { CommonModule, DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { apiUrl, generalLookupsApi } from '@constants/api.constant';
import { IPagination } from '@models/IPagination.model';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { HelpersService } from '@services/helpers.service';
import { TableService } from '@services/table.service';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { TableModule } from 'primeng/table';
import { Subscription, firstValueFrom, tap } from 'rxjs';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { LoadingService } from '@services/loading.service';
import * as XLSX from 'xlsx';
import * as FileSaver from 'file-saver';
@Component({
  standalone: true,
  imports: [
    TranslateModule,
    ReactiveFormsModule,
    FormsModule,
    EbtikarInputComponent,
    EbtikarSelectComponent,
    ButtonModule,
    TableModule,
    MultiSelectModule,
    FormatValuePipe,
    CommonModule,
  ],
  selector: 'app-customer-indebtedness',
  templateUrl: './customer-indebtedness.component.html',
})
export class CustomerIndebtednessComponent implements OnInit {
  filters: any;
  branches: any;
  customerIndebtedness: any;
  salesPersons: any[];
  clients: any[];
  clientGroups: any[];
  changedColumns: any;
  showClearFilters: any;
  filterForm: FormGroup;
    loadingService = inject(LoadingService);
  allColumns: any[] = [];
  pagination: IPagination;
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  tableStorage = 'customer-indebtedness-list-table';
  defaultStorage = 'customer-indebtedness-default-selected';
  defaultSelected: any[] = [
    { field: 'ClientName', header: 'ClientName' },
    { field: 'DocName', header: 'DocType' },
    { field: 'Debit', header: 'DrAmount' },
    { field: 'Credit', header: 'CrAmount' },
    { field: 'Balance', header: 'balance' },
    { field: 'Notes', header: 'Notes' },
  ];
  paymentTypes = [
    { name: 'cash', value: 2 },
    { name: 'debt', value: 1 },
    { name: 'both', value: 3 },
  ];
  printWithTotal=false;
  fb = inject(FormBuilder);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  tableService = inject(TableService);
  translate = inject(TranslateService);

  async ngOnInit() {
    this.getSalesPersons();
    this.initForm();
    await this.InitTable();
    if( !this.filterForm.get('payment')?.value){
      this.filterForm.get('payment')?.setValue(3);
    }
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
      this.customerIndebtedness?.length
        ? this.customerIndebtedness[0]
        : [
            'ClientName',
            'CreatedDate',
            'DocNo',
            'DocName',
            'Debit',
            'Credit',
            'Notes',
          ],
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

  columnsReorder(ev: any): void {
    this._selectedColumns = ev.columns;
    this.helpers.setItemToLocalStorage(this.defaultStorage, ev.columns);
  }

  getSalesPersons(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService.get(`${generalLookupsApi}/GetSalesPersons`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.salesPersons = res.Obj;
            this.loadingService.stop();
          }
        })
      )
    );
  }
  salesPersonChange(row :any){
    this.loadingService.start();
    firstValueFrom(
      this.dataService.get(`${generalLookupsApi}/GetClientsBySalesMan?salesManId=${row.Id}`).pipe(
        tap((res) => {
          if (res?.IsSuccess) {
            this.clients = res.Obj;
            this.loadingService.stop();
          }
        })
      )
    );
  }
  initForm(): void {
    let fromDate;
    let toDate;
    let payment;
    let salesPersonId;
    let clientId;

    this.filterForm = this.fb.group({
      fromDate: [fromDate],
      toDate: [toDate],
      payment: [payment, [Validators.required]],
      salesPersonId: [salesPersonId, [Validators.required]],
      clientId: [clientId],
    });
  }

  applyFilter() {
    this.showClearFilters = true;
    this.filters = {
      ...this.filterForm.value,
      toDate: this.helpers.formatDate(this.filterForm.value.toDate),
      fromDate: this.helpers.formatDate(this.filterForm.value.fromDate),
    };
    this.getCustomerIndebtedness();
  }

  clearFilters(): void {
    this.filterForm.reset();
    this.filters = {};
    this.showClearFilters = false;
    this.customerIndebtedness = [];
  }
  clientData :any[] =[];
  getCustomerIndebtedness(): void {
    this.loadingService.start();
    this.clientData = [];

    firstValueFrom(
      this.dataService
        .post(
          `${apiUrl}/XtraAndPosMobileReport/SalesPersonClientsStatementGl`,
          this.filters
        )
        .pipe(
          tap(async (res) => {
            if (res?.IsSuccess) {
              const datePipe = new DatePipe('en-US'); // تحديد التنسيق العام

              this.customerIndebtedness = res.Obj.map((client: any) => ({
                ...client,
                DocDate: client.DocDate ? datePipe.transform(client.DocDate, 'dd/MM/yyyy') : null
              }));
              if (this.printWithTotal) {
                const groupedData: { [key: string]: any } = {};

                // تجميع القيم لكل عميل بناءً على ClientId أو PersonalId
                this.customerIndebtedness.forEach((client: any) => {
                  const clientKey = client.ClientId || client.PersonalId;
                  if (!clientKey) return;

                  if (!groupedData[clientKey]) {
                    groupedData[clientKey] = {
                      clientId: clientKey,
                      clientName: client.ClientName || "", // حفظ الاسم إن وجد
                      Debit: 0,
                      Credit: 0
                    };
                  }

                  groupedData[clientKey].Debit += client.Debit;
                  groupedData[clientKey].Credit += client.Credit;
                    groupedData[clientKey].clientName = this.clients.find( (c: any) => (c.Id === clientKey))?.NameAr
                });

                this.clientData = Object.values(groupedData).map((client: any) => ({
                  ClientName: client.clientName,
                  DocName: client.Debit < client.Credit ? "حساب دائن" : "حساب مدين",
                  Debit: client.Debit,
                  Credit: client.Credit,
                  Balance: Number((client.Debit - client.Credit).toFixed(2)),
                  Notes: client.Notes
                }));

              } else {
                this.customerIndebtedness.forEach((client: any) => {
                  client.statementType = client.Debit < client.Credit ? "حساب دائن" : "حساب مدين";
                    client.ClientName = this.clients.find( (c: any) => (c.Id === client.ClientId || c.Id === client.PersonalId))?.NameAr;
                    client.Balance = Number((client.Debit - client.Credit).toFixed(2))
                  this.clientData.push(client);
                });
              }

              this.loadingService.stop();
              await this.InitTable();
            }
          })
        )
    );
}




  changeType(){
    this.printWithTotal=!this.printWithTotal;
  }
  printPdf(form: any) {
    if (this.filterForm.valid) {
        this.loadingService.start();
        this.dataService
            .post(`${apiUrl}/XtraAndPosMobileReport/SalesPersonClientsStatementGl`, this.filters)
            .subscribe((value: any) => {
                const datePipe = new DatePipe('en-US');
                let processedData = value.Obj.map((client: any) => ({
                    ...client,
                    DocDate: client.DocDate ? datePipe.transform(client.DocDate, 'dd/MM/yyyy') : null
                }));

                let items = '';
                let header = '';

                if (this.printWithTotal) {
                    const groupedData: { [key: string]: any } = {};

                    processedData.forEach((client: any) => {
                        const clientKey = client.ClientId || client.PersonalId;
                        if (!clientKey) return;

                        if (!groupedData[clientKey]) {
                            groupedData[clientKey] = {
                                clientId: clientKey,
                                clientName: client.ClientName || "",
                                Debit: 0,
                                Credit: 0
                            };
                        }

                        groupedData[clientKey].Debit += client.Debit;
                        groupedData[clientKey].Credit += client.Credit;

                        groupedData[clientKey].clientName = this.clients.find( (c: any) => (c.Id === clientKey))?.NameAr

                    });

                    const aggregatedClients = Object.values(groupedData).map((client: any) => ({
                        ClientName: client.clientName,
                        DocName: client.Debit < client.Credit ? "حساب دائن" : "حساب مدين",
                        Debit: client.Debit,
                        Credit: client.Credit,
                        Notes: Number((client.Debit - client.Credit).toFixed(2))
                    }));

                    header = `
                        <th>الاجمالي</th>
                        <th>نوع البيان</th>
                        <th>دائن</th>
                        <th>مدين</th>
                        <th>اسم العميل</th>
                    `;

                    items = aggregatedClients.map(client => `
                        <tr>
                            <td>${client.Notes}</td>
                            <td>${client.DocName}</td>
                            <td>${client.Credit}</td>
                            <td>${client.Debit}</td>
                            <td>${client.ClientName}</td>
                        </tr>
                    `).join('');

                } else {
                    processedData.forEach((client: any) => {
                        client.statementType = client.Debit < client.Credit ? "حساب دائن" : "حساب مدين";
                        client.ClientName = this.clients.find( (c: any) => (c.Id === client.ClientId || c.Id === client.PersonalId))?.NameAr

                    });

                    header = `
                        <th>الاجمالي</th>
                        <th>نوع البيان</th>
                        <th>دائن</th>
                        <th>مدين</th>
                        <th>نوع المستند</th>
                        <th>رقم المستند</th>
                        <th>اسم العميل</th>
                        <th>تاريخ العمليه</th>
                    `;

                    items = processedData.map((client:any) => `
                        <tr>
                            <td>${client.Debit - client.Credit}</td>
                            <td>${client.statementType}</td>
                            <td>${client.Credit}</td>
                            <td>${client.Debit}</td>
                            <td>${client.DocName}</td>
                            <td>${client.DocNo}</td>
                            <td>${client.ClientName}</td>
                            <td>${client.DocDate}</td>
                        </tr>
                    `).join('');
                }

                this.loadingService.stop();

                const reportHtmlTemplate = `
                    <!DOCTYPE html>
                    <html lang="ar">
                    <head>
                        <meta charset="UTF-8">
                        <meta http-equiv="X-UA-Compatible" content="IE=edge">
                        <meta name="viewport" content="width=device-width, initial-scale=1.0">
                        <title>كشف حساب عميل</title>
                        <style>
                            body { font-family: Arial, sans-serif; margin: 20px; }
                            .container { margin: auto; width: 700px; }
                            .report-detail { border-collapse: collapse; width: 100%; }
                            .report-detail th, .report-detail td {
                                border: 1px solid black; padding: 8px; text-align: center;
                            }
                        </style>
                    </head>
                    <body>
                        <div class="container">
                            <table class="report-detail">
                                <thead>
                                    <tr>${header}</tr>
                                </thead>
                                <tbody>${items}</tbody>
                            </table>
                        </div>
                    </body>
                    </html>
                `;

                const newWin = window.open("");
                newWin?.document.open();
                newWin?.document.write(reportHtmlTemplate);
                newWin?.document.close();

                setTimeout(() => {
                    newWin?.print();
                    newWin?.close();
                }, 500);
            });
    }
}


exportToExcel(): void {
  this.loadingService.start();
  let data: any[] = [];

  if (this.printWithTotal) {
    data = this.clientData.map((client) => {
      let newObj: any = {
        ClientName: client.ClientName,
        DocName: client.DocName,
        Debit: client.Debit,
        Credit: client.Credit,
        Balance: client.Balance,
      };
      return this.helpers.translateObjectKeys(newObj);
    });
  } else {
    data = this.clientData.map((client) => {
      let newObj: any = {
        ClientName: client.ClientName,
        DocDate: client.DocDate,
        DocNo: client.DocNo,
        DocName: client.DocName,
        Debit: client.Debit,
        Credit: client.Credit,
        Balance: client.Balance,
        Notes: client.Notes,
      };
      return this.helpers.translateObjectKeys(newObj);
    });
  }

  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Sheet1');
  const excelBuffer: any = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  const exportedFile: Blob = new Blob([excelBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  FileSaver.saveAs(exportedFile, `Customer_Indebtedness_${this.printWithTotal ? 'Total' : 'Details'}.xlsx`);
  this.loadingService.stop();
}
   base64toBlob(base64Data: string, contentType: string): Blob
   {
    const byteCharacters = atob(base64Data);
    const byteArrays = [];
    for (let offset = 0; offset < byteCharacters.length; offset += 512) {    const slice = byteCharacters.slice(offset, offset + 512);
      const byteNumbers = new Array(slice.length);
      for (let i = 0; i < slice.length; i++)
       {
        byteNumbers[i] = slice.charCodeAt(i);
       }
      const byteArray = new Uint8Array(byteNumbers);    byteArrays.push(byteArray);
    }
    const blob = new Blob(byteArrays, { type: contentType });  return blob;
  }
}
