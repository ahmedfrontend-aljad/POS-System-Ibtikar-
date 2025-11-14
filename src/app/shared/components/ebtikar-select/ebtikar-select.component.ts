import {
  ChangeDetectorRef,
  Component,
  EventEmitter,
  inject,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  Output,
  SimpleChanges,
  ViewChild,
} from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  Subscription,
  firstValueFrom,
  Subject,
  Observable,
  concat,
  of,
  distinctUntilChanged,
  tap,
  switchMap,
  catchError,
  filter,
  debounceTime,
  map,
} from 'rxjs';
import { CommonModule } from '@angular/common';
import { DataService } from '@services/data.service';
import { trackBy } from '@constants/general.constant';
import { HelpersService } from '@services/helpers.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { NgSelectComponent, NgSelectModule } from '@ng-select/ng-select';

@Component({
  standalone: true,
  imports: [
    FormsModule,
    CommonModule,
    NgSelectModule,
    TranslateModule,
    ReactiveFormsModule,
  ],
  selector: 'app-ebtikar-select',
  templateUrl: './ebtikar-select.component.html',
})
export class EbtikarSelectComponent implements OnInit, OnDestroy, OnChanges {
  @ViewChild('ngSelect', { static: false }) ngSelect: NgSelectComponent;
  @Input() label?: string;
  @Input() items: any = [];
  @Input() bindLabel?: any;
  @Input() apiUrl!: string;
  @Input() clearable = true;
  @Input() searchable = true;
  @Input() IsMultiple = false;
  @Input() isReadOnly = false;
  @Input() placeholder!: string;
  @Input() serverSearch = false;
  @Input() hasStaticValues? = false;
  @Input() hasMultipleLabels = false;
  @Input() responsePath!: string;
  @Input() groupBy = 'selectAllGroup';
  @Input({ required: true }) bindValue!: any;
  @Input({ required: true }) control!: AbstractControl;
  @Input() isPaginated!: boolean;
  @Input() queryParams: object;
  @Input() searchBy: string;
  @Input() customData: any[] = [];
  @Input() uid?: any;
  @Input() numberType: boolean;

  @Input() isAddTag?: any;
  @Input() isAddNewLine?: any;
  @Input() hasAccountCode: boolean;
  @Input() labelWithCode: boolean;

  @Output() emitChanged = new EventEmitter<any>();
  @Output() emitAdded = new EventEmitter<any>();
  @Output() emitRemoved = new EventEmitter<any>();

  pageNo = 1;
  loading = false;
  searchInput$ = new Subject<string>();
  asyncedItems$: Observable<any[]>;
  subs: Subscription[] = [];
  pagination: any;
  validators = Validators;
  trackBy = trackBy;

  cd = inject(ChangeDetectorRef);
  helpers = inject(HelpersService);
  dataService = inject(DataService);
  translate = inject(TranslateService);

  get formControl(): FormControl {
    return this.control as FormControl;
  }

  getChangedItem(ev: any): void {
    this.emitChanged.emit(ev);
  }
  getAddedItem(ev: any): void {
    this.emitAdded.emit(ev);
  }
  getRemovedItem(ev: any): void {
    this.emitRemoved.emit(ev);
  }

  searchByLabelInStatic(term: any, item: any) {
    term = term.toLocaleLowerCase();
    return item.translatedName?.includes(term);
  }

  searchByLabelInDynamic(term: string, item: any) {
    term = term?.toLocaleLowerCase();
    return (
      item?.NameAr?.toLocaleLowerCase()?.indexOf(term) > -1 ||
      item?.NameEn?.toLocaleLowerCase()?.indexOf(term) > -1 ||
      item?.Code?.indexOf(term) > -1
    );
  }

  ngOnDestroy(): void {
    this.subs.forEach((sub) => sub.unsubscribe());
  }

  ngOnInit(): void {
    if (this.uid) {
      this.formControl.setValue(this.uid);
    }
    if (this.hasStaticValues && this.items?.length) {
      this.translateStaticItems();
      this.subs.push(
        this.translate.onLangChange.subscribe((_) => {
          this.translateStaticItems();
        })
      );
    }
    if (!this.serverSearch && this.apiUrl) {
      this.getData();
    }
    if (this.serverSearch && !this.isPaginated) {
      this.loadSyncedItems();
    }
    if (this.serverSearch && this.isPaginated) {
      firstValueFrom(
        this.dataService
          .post(`${this.apiUrl}`, null, {
            params: {
              pageNumber: 1,
              pageSize: 10,
            },
          })
          .pipe(
            tap((res) => {
              if (res?.IsSuccess) {
                this.customData = this.convertStaticPathIntoDynamic(res);
                this.loadSyncedItems();
              }
            })
          )
      );
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (this.serverSearch && changes?.customData?.currentValue) {
      this.customData = changes.customData.currentValue;
      this.loadSyncedItems();
    }
  }

  getData(): void {
    let params = {};
    firstValueFrom(
      this.dataService.get(this.apiUrl, { params }).pipe(
        tap((res) => {
          this.items = this.responsePath
            ? this.convertStaticPathIntoDynamic(res)
            : res;

          if (this.IsMultiple) {
            this.items.forEach((el: any) => {
              el['selectAllGroup'] = 'selectAllGroup';
              el['selected'] = false;
            });
          }
        })
      )
    );
  }

  onSearch(ev: any) {
    if (!ev?.term) return;
    if (this.numberType == true) return;
    const convertedTerm = this.helpers.convertToArabicNumbers(
      ev.term,
      this.numberType
    );
    this.searchInput$.next(convertedTerm);
    if (this.ngSelect) {
      this.ngSelect.searchTerm = convertedTerm;
    }
  }
  private loadSyncedItems() {
    this.asyncedItems$ = concat(
      of(this.customData || []),
      this.searchInput$.pipe(
        distinctUntilChanged(),
        debounceTime(300),
        filter((term) => !!term && term.length >= 1),
        tap((ـ) => (this.loading = true)),
        switchMap((term) => {
          let params: any = {};
          if (this.searchBy) {
            params[this.searchBy] = term;
          }
          if (this.isPaginated) {
            params['pageNumber'] = 1;
            params['pageSize'] = 10;
          }
          if (this.isPaginated) {
            return this.dataService
              .post(`${this.apiUrl}`, null, { params })
              .pipe(
                catchError(() => of([])),
                map((res) => this.convertStaticPathIntoDynamic(res)),
                tap((res) => {
                  if (res?.length == 1) {
                    this.getChangedItem(res[0]);
                    this.formControl.setValue(res[0][this.bindValue]);
                    this.ngSelect.close();
                    this.ngSelect.blur();
                  }
                  this.loading = false;
                  this.cd.markForCheck();
                })
              );
          }
          return this.dataService.get(`${this.apiUrl}`, { params }).pipe(
            catchError(() => of([])),
            map((res) => this.convertStaticPathIntoDynamic(res)),
            tap((res) => {
              if (res?.length == 1) {
                this.getChangedItem(res[0]);
                this.formControl.setValue(res[0][this.bindValue]);
                this.ngSelect.close();
                this.ngSelect.blur();
              }
              this.loading = false;
              this.cd.markForCheck();
            })
          );
        })
      )
    );
  }

  convertStaticPathIntoDynamic(res: any): any {
    let result: any = res;
    let parts = this.responsePath.split('.');
    parts.forEach((part) => {
      result = result[part];
      if (result === undefined || result === null) {
        return undefined;
      }
    });
    return result;
  }

  async translateStaticItems() {
    this.items = await Promise.all(
      this.items.map(async (item: any) => {
        const translatedValue = await firstValueFrom(
          this.translate.get(`${item[this.bindLabel]}`)
        );
        return {
          ...item,
          translatedName: translatedValue,
        };
      })
    );
  }

  // Add a method to close dropdown
  closeDropdown() {
    if (this.ngSelect.isOpen) {
      this.ngSelect.close();
    }
  }
}
