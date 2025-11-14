import { Toast } from '@enums/toast.enum';
import { TableModule } from 'primeng/table';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { CommonModule } from '@angular/common';
import { apiUrl, loansApi } from '@constants/api.constant';
import { DataService } from '@services/data.service';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { ToastService } from '@services/toast-service';
import { MultiSelectModule } from 'primeng/multiselect';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { firstValueFrom, map, Subscription, tap } from 'rxjs';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { CustomTableService } from '@services/custom-table.service';
import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';

@Component({
  standalone: true,
  imports: [
    TranslateModule,
    TableModule,
    ButtonModule,
    MultiSelectModule,
    FormsModule,
    FormatValuePipe,
    CommonModule,
    RouterModule,
  ],
  selector: 'app-loans-list',
  templateUrl: './loans-list.component.html',
})
export class LoansListComponent implements OnInit, OnDestroy {
  loans: any[];
  changedColumns: any;
  allColumns: any[] = [];
  subs: Subscription[] = [];
  _selectedColumns: any[] = [];
  employeeData: any[] = [];
  tableStorage = 'loans-list-table';
  defaultStorage = 'loans-list-default-selected';
  defaultSelected: any[] = [
    { field: 'EmployeeId', header: 'employeeName' },
    { field: 'StartInstallment', header: 'installmentStartDate' },
    { field: 'Totaloan', header: 'totalLoanAmount' },
    { field: 'Debts', header: 'debts' },
    { field: 'CurrencyId', header: 'currency' },
  ];

  modal = inject(NgbModal);
  toast = inject(ToastService);
  route = inject(ActivatedRoute);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  tableService = inject(CustomTableService);
  loadingService = inject(LoadingService);
  translate = inject(TranslateService);

  async ngOnInit() {
    firstValueFrom(
      this.route.data.pipe(
        map((res) => res.loans),
        tap((res) => {
          if (res.IsSuccess) {
            this.loans = res.Obj.Loans;
          }
        })
      )
    );
    this.getEmployees()
    await this.InitTable();
  }
  getEmployee(id: any): any {
    if(this.employeeData.length>0){
       return this.employeeData.find((r) => r.Id === id)?.NameAr;
     }
  }
  getEmployees(){
    this.loadingService.start();
    firstValueFrom(
      this.dataService.get(`${apiUrl}/XtraAndPOS_HREmployee/GetHREmployeeService`).pipe(
        tap(async (res) => {
          if (res.IsSuccess) {
            this.employeeData = res.Obj.emp;
            await this.InitTable();
            this.loadingService.stop();
          }
        })
      )
    );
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
        this.loans[0] || this.defaultSelected.map((obj) => obj.field),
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

  getLoans(): void {
    this.loadingService.start();
    firstValueFrom(
      this.dataService.get(`${loansApi}/GetLoanService`).pipe(
        tap(async (res) => {
          if (res.IsSuccess) {
            this.loans = res.Obj.Loans;
            await this.InitTable();
            this.loadingService.stop();
          }
        })
      )
    );
  }

  delete(item: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deleteLoan',
      description: 'areYouSureToDelete',
      name: this.helpers.getTranslatedName(item),
    };
    modalRef.result.then((res) => {
      if (res) {
        this.loadingService.start();
        firstValueFrom(
          this.dataService
            .delete(`${loansApi}/DeleteLoanService?id=${item.Id}`)
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.loadingService.stop();
                  this.toast.show(Toast.deleted, {
                    classname: Toast.success,
                  });
                  this.getLoans();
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
