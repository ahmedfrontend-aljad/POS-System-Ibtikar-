import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  standalone:true,
  name: 'timeOnly'
})
export class TimeOnlyPipe implements PipeTransform {
  transform(value: string): string {
    const date = new Date(value);
    return date.toTimeString().split(' ')[0];
  }
}
