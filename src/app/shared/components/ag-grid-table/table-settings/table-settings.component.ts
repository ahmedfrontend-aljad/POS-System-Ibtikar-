import { CommonModule } from '@angular/common';
import { Component, inject, Input, OnInit } from '@angular/core';
import {
  FormBuilder,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import { EbtikarSelectComponent } from '@components/ebtikar-select/ebtikar-select.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { Toast } from '@enums/toast.enum';
import { NgbActiveModal } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule, TranslateStore } from '@ngx-translate/core';
import { HelpersService } from '@services/helpers.service';
import { ToastService } from '@services/toast-service';

@Component({
  selector: 'app-table-settings',
  templateUrl: './table-settings.component.html',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    TranslateModule,
    EbtikarSelectComponent,
    ReactiveFormsModule,
    SubmitButtonComponent,
  ],
})
export class TableSettingsComponent implements OnInit {
  @Input() gridApi: any;
  @Input() isRowGroupFeature: boolean;
  @Input() appliedSettings: any;
  @Input() originalData: any;
  settingsForm: FormGroup;
  showHeaders = true;
  selectAll: boolean;
  visibleColumns: any[] = [];
  searchText = '';
  calculationsResultsOptions = [
    { name: 'forPage', value: 'forPage' },
    { name: 'forAll', value: 'forAll' },
  ];
  dataDisplayMethods = [
    { name: 'normal', value: 'normal' },

    { name: 'grouped', value: 'grouped' },
  ];
  arithmeticOperations = [
    { name: 'Sum', value: 'Sum' },
    { name: 'Avg', value: 'Avg' },
    { name: 'Min', value: 'Min' },
    { name: 'Max', value: 'Max' },
  ];
  copyModeNormalList = [
    {
      name: 'forPage',
      value: 'forPage',
    },
    {
      name: 'selectedOnly',
      value: 'SelectedOnly',
    },
    {
      name: 'allData',
      value: 'allData',
    },
  ];
  copyModeGroupList = [
    { name: 'groupsOnly', value: 'GroupOnly' },
    { name: 'groupsAndAllChildren', value: 'GroupAndAllChildren' },
    { name: 'selectedGroupsOnly', value: 'SelectedGroupOnly' },
    {
      name: 'selectedGroupsAndAllChildren',
      value: 'SelectedGroupAndAllChildren',
    },
    { name: 'selectedOnly', value: 'SelectedOnly' },
  ];
  filterOptions = [
    {
      name: 'forPage',
      value: 'forPage',
    },
    {
      name: 'forAll',
      value: 'forAll',
    },
  ];
  sortOptions = [
    {
      name: 'forPage',
      value: 'forPage',
    },
    {
      name: 'forAll',
      value: 'forAll',
    },
  ];

  modal = inject(NgbActiveModal);
  translate = inject(TranslateStore);
  toast = inject(ToastService);
  helpers = inject(HelpersService);
  fb = inject(FormBuilder);

  ngOnInit(): void {
    this.initForm();
    this.getTableColumns();
    this.selectAll = this.visibleColumns.every((col) => col.checked);
  }

  initForm(): void {
    let footerOption = this.appliedSettings.footerOption;
    let aggOption = this.appliedSettings.aggOption;
    let normalOrGrouped = this.appliedSettings.normalOrGrouped;
    let copyModeFlat = this.appliedSettings.copyModeFlat;
    let copyModeGroup = this.appliedSettings.copyModeGroup;
    let filter = this.appliedSettings.filter;
    let sort = this.appliedSettings.sort;
    let isPaged = this.appliedSettings?.isPaged;
    this.settingsForm = this.fb.group({
      aggOption: [aggOption],
      footerOption: [footerOption],
      normalOrGrouped: [normalOrGrouped],
      copyModeFlat: [copyModeFlat],
      copyModeGroup: [copyModeGroup],
      filter: [filter],
      sort: [sort],
      isPaged: [isPaged],
    });
  }

  getTableColumns(): void {
    // gridApi.getAllColumns() to get both visible and hidden columns
    // gridApi.getAllDisplayedColumns() to get only visible columns
    const allCols = this.gridApi.getAllDisplayedColumns() || [];
    this.visibleColumns = allCols
      .filter(
        (col: any) =>
          col.getColDef().field && col.getColDef().field !== 'actions'
      )
      .map((col: any) => {
        const def = col.getColDef();
        return {
          field: def.field!,
          headerName: def.headerName!,
          checked: true,
        };
      });
  }

  toggleSelectAll(): void {
    this.visibleColumns.forEach((col) => (col.checked = this.selectAll));
  }

  onColumnCheckChange(): void {
    this.selectAll = this.visibleColumns.every((col) => col.checked);
  }

  get filteredColumns() {
    if (!this.searchText.trim()) return this.visibleColumns;
    const lower = this.searchText.toLowerCase();
    return this.visibleColumns.filter(
      (col) =>
        col.headerName?.toLowerCase().includes(lower) ||
        col.field?.toLowerCase().includes(lower)
    );
  }

  get isAnyColumnSelected(): boolean {
    return this.filteredColumns?.every((col) => !col.checked);
  }

  // Prepare export data - returns { headers, fields, data } or null if no columns selected
  prepareData(): { headers: string[]; fields: string[]; data: any[] } | null {
    const columns = this.visibleColumns.filter((col) => col.checked);
    if (!columns.length) {
      this.toast.show('Please select at least one column.', {
        classname: Toast.error,
      });
      return null;
    }
    const fields = columns.map((c) => c.field);
    const headers = columns.map((c) => c.headerName);
    const rowsToExport = this.getRowsToProcess();

    const data = rowsToExport.map((row) => {
      if (row.__isGroup) {
        const obj: any = {};
        obj[fields[0]] = `${'  '.repeat(row.level)}[${row.label}]`;
        fields.slice(1).forEach((f) => (obj[f] = ''));
        return obj;
      } else {
        const obj: any = {};
        fields.forEach((f) => {
          obj[f] = row[f] ?? row.data?.[f] ?? '';
        });
        return obj;
      }
    });

    return { headers, fields, data };
  }

  getRowsToProcess(): any[] {
    let rows: any[] = [];
    if (this.settingsForm.get('normalOrGrouped')!.value == 'normal') {
      switch (this.settingsForm.get('copyModeFlat')!.value) {
        case 'forPage': {
          this.gridApi.forEachNodeAfterFilterAndSort((node: any) => {
            if (node.data) {
              rows.push(this.extractRow(node));
            }
          });
          break;
        }
        case 'SelectedOnly': {
          const selected = this.gridApi.getSelectedNodes();
          selected.forEach((node: any) => {
            if (node.data) {
              rows.push(this.extractRow(node));
            }
          });
          break;
        }
        case 'allData': {
          rows = this.originalData.map((dataItem: any) => {
            const obj: any = {};
            this.visibleColumns
              .filter((c) => c.checked)
              .forEach((c) => {
                obj[c.field] = dataItem[c.field] ?? '';
              });
            return obj;
          });
          break;
        }
      }
    } else {
      switch (this.settingsForm.get('copyModeGroup')!.value) {
        case 'GroupOnly':
          this.gridApi.forEachNodeAfterFilterAndSort((node: any) => {
            if (node.data.isGroup) {
              rows.push({
                __isGroup: true,
                label: node.data.ProducttName,
                level: 0,
              });
            }
          });
          break;

        case 'GroupAndAllChildren':
          this.gridApi.forEachNodeAfterFilterAndSort((node: any) => {
            if (node.level === 0 && node.data.isGroup) {
              rows.push({
                __isGroup: true,
                label: node.data.ProducttName,
                level: 0,
              });
              for (const child of node?.data?.children) {
                rows.push({
                  __isGroup: false,
                  ...child,
                  level: 1,
                });
              }
            }
          });
          break;

        case 'SelectedGroupOnly':
          const selectedNodes = this.gridApi.getSelectedNodes();
          selectedNodes.forEach((node: any) => {
            if (node.data.isGroup) {
              rows.push({
                __isGroup: true,
                label: node.data.ProducttName,
                level: 0,
              });
            }
          });
          break;

        case 'SelectedGroupAndAllChildren':
          const selectedGroups = this.gridApi
            .getSelectedNodes()
            .filter((node: any) => node.data.isGroup);
          selectedGroups.forEach((node: any) => {
            rows.push({
              __isGroup: true,
              label: node.data.ProducttName,
              level: 0,
            });
            for (const child of node?.data?.children) {
              rows.push({
                __isGroup: false,
                ...child,
                level: 1,
              });
            }
          });
          break;

        case 'SelectedOnly':
          this.gridApi.getSelectedNodes().forEach((node: any) => {
            if (node.data?.isGroup) {
              rows.push({
                __isGroup: true,
                label: node.data.ProducttName,
                level: node.level ?? 0,
              });
            } else if (node.data) {
              rows.push({
                ...this.extractRow(node),
                level: node.level ?? 0,
              });
            }
          });
          break;
      }
    }

    return rows;
  }

  extractRow(node: any): any {
    const obj: any = {};
    this.visibleColumns
      .filter((c) => c.checked)
      .forEach((c) => {
        obj[c.field] = node.data[c.field] ?? '';
      });
    return obj;
  }

  // Copy to clipboard
  copySettings() {
    const exp = this.prepareData();
    if (!exp) return;

    let text = '';
    if (this.showHeaders) text += exp.headers.join('\t') + '\n';
    text += exp.data
      .map((row) => {
        if (row.__isGroup) return `${'  '.repeat(row.level)}[${row.label}]`;
        return exp.fields.map((f) => row[f]).join('\t');
      })
      .join('\n');

    navigator.clipboard
      .writeText(text)
      .then(() => this.toast.show(Toast.copied, { classname: Toast.success }));
  }

  exportExcel() {
    const exp = this.prepareData();
    if (!exp) return;

    const arr = exp.data.map((row) =>
      exp.fields.reduce((o, f) => ((o[f] = row[f]), o), {} as any)
    );
    this.helpers.exportToExcel(arr, 'ExportedData', this.showHeaders);
  }

  printTable() {
    const exp = this.prepareData();
    if (!exp) return;

    const rowsHtml = exp.data
      .map((row) => {
        if (row.__isGroup) {
          return `<tr><td colspan="${
            exp.fields.length
          }"><strong>${'&nbsp;'.repeat(row.level * 2)}[${
            row.label
          }]</strong></td></tr>`;
        }
        return `<tr>${exp.fields
          .map((f) => `<td>${row[f] ?? ''}</td>`)
          .join('')}</tr>`;
      })
      .join('');

    const tableHeaders = this.showHeaders
      ? `<thead><tr>${exp.headers
          .map((h) => `<th>${h}</th>`)
          .join('')}</tr></thead>`
      : '';

    const html = `
      <html><head><style>
        body { font-family: sans-serif; padding: 20px;direction: ${
          this.translate.currentLang === 'ar' ? 'rtl' : 'ltr'
        }; }
        table { width: 100%; border-collapse: collapse; }
        th, td { border: 1px solid #ddd; padding: 6px; white-space: nowrap;text-align:${
          this.translate.currentLang === 'ar' ? 'right' : 'left'
        }; }
      </style></head><body>
        <table>
          ${tableHeaders}
          <tbody>${rowsHtml}</tbody>
        </table>
        <script>window.print()</script>
      </body></html>`;

    const w = window.open('', '_blank');
    if (w) {
      w.document.write(html);
      w.document.close();
    }
  }
}
