import {
  Component,
  EventEmitter,
  inject,
  Input,
  Output,
  ViewChild,
} from '@angular/core';
import {
  AbstractControl,
  FormControl,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  CountryISO,
  NgxIntlTelInputModule,
  PhoneNumberFormat,
  SearchCountryField,
} from 'ngx-intl-tel-input';

import { CommonModule } from '@angular/common';

import { USER_PROFILE } from '@constants/general.constant';
import { TranslateModule } from '@ngx-translate/core';
import { HelpersService } from '@services/helpers.service';
import { FlatpickrModule } from 'angularx-flatpickr';
import { NgxMaterialTimepickerModule } from 'ngx-material-timepicker';
import { Calendar, CalendarModule } from 'primeng/calendar';
import { InputNumberModule } from 'primeng/inputnumber';
import { firstValueFrom, interval, tap } from 'rxjs';

@Component({
  standalone: true,
  imports: [
    CommonModule,
    TranslateModule,
    ReactiveFormsModule,
    InputNumberModule,
    FlatpickrModule,
    NgxIntlTelInputModule,

    NgxMaterialTimepickerModule,
    CalendarModule,
  ],
  selector: 'app-ebtikar-input',
  templateUrl: './ebtikar-input.component.html',
  styleUrls: ['./ebtikar-input.component.scss'],
})
export class EbtikarInputComponent {
  @ViewChild('calendar') calendar: Calendar;
  @Input({ required: true }) control: AbstractControl;
  @Input() label?: string;
  @Input() readonly = false;
  @Input() type?: string;
  @Input() placeholder: string;
  @Input() patternMessage?: string;
  @Input() addon?: string;
  @Input() phoneValidation = false;
  @Output() emitChanged = new EventEmitter<any>();
  @Output() emitKeyDown = new EventEmitter<any>();

  nextArrow = '<i class="fas fa-arrow-right"></i>';
  prevArrow = '<i class="fas fa-arrow-left"></i>';

  preferredCountries: CountryISO[] = [CountryISO.SaudiArabia];
  CountryISO = CountryISO;
  SearchCountryField = SearchCountryField;
  PhoneNumberFormat = PhoneNumberFormat;
  passwordVisible = false;
  validators = Validators;


  helpers = inject(HelpersService);

  public onReady(): void {
  
  }

  get formControl(): FormControl {
    return this.control as FormControl;
  }

  getChangedItem(ev: any): void {
    firstValueFrom(
      interval(250).pipe(
        tap((_) => {
          this.emitChanged.emit(ev);
        })
      )
    );
  }

  getFinalVal(ev: any) {
    this.emitKeyDown.emit(ev);
  }

  onMonthChange(event: any): void {
    if (
      this.helpers.getItemFromLocalStorage(USER_PROFILE)?.BranchSettings
        ?.IntegrateWithRsd
    ) {
      const month = event.month - 1;
      const year = event.year;
      this.formControl.setValue(new Date(year, month, 1));
      this.emitChanged.emit();
      this.calendar.hideOverlay();
    }
  }

  onInputDateChange(ev: any) {
    // const parsedDate = this.parseDate(ev.target.value);
    // if (parsedDate) {
    //   console.log(parsedDate);
    // }
    // if (parsedDate) {
    //   this.formControl.setValue(parsedDate);
    //   this.emitChanged.emit();
    //   this.calendar.hideOverlay();
    // }
  }

  parseDate(dateStr: string): Date | null {
    const parts = dateStr.split('/');
    if (parts.length === 3) {
      const day = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const year = parseInt(parts[2], 10);
      if (day > 0 && day <= 31 && month >= 0 && month <= 11 && year > 0) {
        const date = new Date(year, month, day);
        if (
          date.getDate() === day &&
          date.getMonth() === month &&
          date.getFullYear() === year
        ) {
          return date;
        }
      }
    }
    return null;
  }

  togglePasswordVisibility() {
    this.passwordVisible = !this.passwordVisible;
  }

  closeCalendar() {
    if (this.calendar?.overlayVisible) {
      this.calendar.hideOverlay();
    }
  }
}
