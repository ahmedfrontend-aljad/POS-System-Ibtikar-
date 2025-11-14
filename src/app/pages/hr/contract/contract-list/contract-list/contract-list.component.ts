import { Component, inject, OnInit, ViewChild } from '@angular/core';
import { FormControl, FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom, tap } from 'rxjs';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { NgbModal, NgbNavModule, NgbOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { MultiSelectModule } from 'primeng/multiselect';
import { DataService } from '@services/data.service';
import { ToastService } from '@services/toast-service';
import { HelpersService } from '@services/helpers.service';
import { LoadingService } from '@services/loading.service';
import { CustomTableService } from '@services/custom-table.service';
import { FormatValuePipe } from '@pipes/format-value.pipe';
import { apiUrl } from '@constants/api.constant';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { AddContractComponent } from '../../add-contract/add-contract/add-contract.component';
import { Toast } from '@enums/toast.enum';
import { Table } from 'primeng/table';
import { ConfirmModalComponent } from '@components/confirm-modal/confirm-modal.component';

@Component({
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    TranslateModule,
    NgbNavModule,
    TableModule,
    ButtonModule,
    MultiSelectModule,
    EbtikarInputComponent,
    FormatValuePipe,
  ],
  selector: 'app-contract-list',
  templateUrl: './contract-list.component.html',
})
export class ContractListComponent implements OnInit {
  searchControl: FormControl = new FormControl('');
  contractData: any[] = [];
  employeeData: any[] = [];
  branchData: any[] = [];
  jobData: any[] = [];
  statusData: any[] = [];
  orgStructuresData: any[] = [];
  allColumns: any[] = [];
  changedColumns: any[] = [];
  _selectedColumns: any[] = [];
  tableStorage = 'contract-list-table';
  defaultStorage = 'contract-list-default-selected';
  defaultSelected = [
    { field: 'ContractNo', header: 'ContractNo' },
    { field: 'EmployeeId', header: 'EmployeeName' },
    { field: 'ContractStartDate', header: 'ContractStartDate' },
    { field: 'ContractPeriod', header: 'ContractPeriod' },
    { field: 'ContractEndDate', header: 'ContractEndDate' },
    { field: 'BasicSalary', header: 'BasicSalary' },
    { field: 'CreatedDate', header: 'CreatedDate' },
  ];
  searchTableVisible = false;

  @ViewChild('dt') dt!: Table;

  router = inject(Router);
  toast = inject(ToastService);
  route = inject(ActivatedRoute);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  loadingService = inject(LoadingService);
  tableService = inject(CustomTableService);
  translate = inject(TranslateService);
  offcanvasService = inject(NgbOffcanvas);
  modal = inject(NgbModal);

  async ngOnInit(): Promise<void> {
    await this.getData();
    await this.refreshTable();
  }

  getData(): void {
this.loadingService.start();
    firstValueFrom(
      this.dataService.get(`${apiUrl}/XtraAndPOS_EmployeeContract/EmployeeContractInit`).pipe(
        tap((res) => {
          if (res?.IsSuccess){
            this.branchData =  res.Obj.branch;
            this.employeeData =  res.Obj.emp;
            this.jobData = res.Obj.jobDif;
this.loadingService.stop();

          }
        })
      )
    );
    firstValueFrom(
      this.dataService.get(`${apiUrl}/XtraAndPOS_LookUps/GetStatus`).pipe(
        tap((res) => (this.statusData = res))
      )
    );

  }

  async refreshTable(): Promise<void> {
this.loadingService.start();

    await firstValueFrom(
      this.dataService.get(`${apiUrl}/XtraAndPOS_EmployeeContract/GetEmployeeContractService`).pipe(
        tap((res) => {
          if (res?.IsSuccess) this.contractData = res.Obj.empContract;
this.loadingService.stop();

        })
      )
    );
    await this.initTable();
  }

  async initTable(): Promise<void> {
    [this.allColumns, this.changedColumns, this._selectedColumns] = await this.tableService.initTableColumns(
      this.contractData[0] || ['ContractNo', 'EmployeeId', 'JobId', 'CreatedDate', 'StatusId'],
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

  onSearch(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.dt.filterGlobal(input.value, 'contains');
  }

  onSearchLookup(searchValue: Event): void {
    const value = (searchValue.target as HTMLInputElement).value.toLowerCase();
    this.employeeData = this.employeeData.filter((emp) =>
      emp.NameAr?.toLowerCase().includes(value) ||
      emp.NameEn?.toLowerCase().includes(value) ||
      emp.Id.toString().includes(value)
    );
    this.searchTableVisible = !!value;
  }

  fillEmp(emp: any): void {
    this.openContractForm(emp);
  }

  openContractForm(contract?: any): void {
    const offCanvasRef = this.offcanvasService.open(AddContractComponent, {
      position: this.translate.currentLang === 'ar' ? 'start' : 'end',
      scroll: true,
      panelClass: 'w-100 w-md-75 w-lg-50',
    });
    offCanvasRef.componentInstance.contract = contract;
    offCanvasRef.result.then((result) => {
      if (result) this.refreshTable();
    });
  }
  showDeleteConfirm(contract: any): void {
    const modalRef = this.modal.open(ConfirmModalComponent);
    modalRef.componentInstance.modalInfo = {
      title: 'deletecontract',
      description: 'areYouSureToDelete',
      name: this.helpers.getTranslatedName(contract),
    };
    modalRef.result.then((res) => {
      if (res) {
        this.loadingService.start();
        firstValueFrom(
          this.dataService
            .delete(`${apiUrl}/XtraAndPOS_EmployeeContract/DeleteEmployeeContractService?id=${contract.Id}`)
            .pipe(
              tap((res) => {
                if (res?.IsSuccess) {
                  this.toast.show(res.Message, { classname: Toast.success });
                  this.refreshTable();
                }
                this.loadingService.stop();
              })
            )
        );
      }
    });
  }


  getBranch(id: any): any {
    return this.branchData.find((r) => r.Id === id);
  }

  getEmployee(id: any): any {
    return this.employeeData.find((r) => r.Id === id);
  }

  getJob(id: any): any {
    return this.jobData.find((r) => r.Id === id);
  }

  getStatus(id: any): any {
    return this.statusData.find((r) => r.id === id);
  }

  getLevelName(id: any): any {
    return this.orgStructuresData.find((r) => r.Id === id);
  }
}