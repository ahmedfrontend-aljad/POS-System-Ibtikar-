import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import {
  FormArray,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
} from '@angular/forms';
import { EbtikarInputComponent } from '@components/ebtikar-input/ebtikar-input.component';
import { SubmitButtonComponent } from '@components/submit-button/submit-button.component';
import { notesClassificationsApi } from '@constants/api.constant';
import { NgbActiveOffcanvas } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';
import { DataService } from '@services/data.service';
import { firstValueFrom, tap } from 'rxjs';

@Component({
  selector: 'app-notes-classifications-drawer',
  standalone: true,
  imports: [
    TranslateModule,
    ReactiveFormsModule,
    EbtikarInputComponent,
    CommonModule,
    SubmitButtonComponent,
  ],
  templateUrl: './notes-classifications-drawer.component.html',
})
export class NotesClassificationsDrawerComponent implements OnInit {
  notesClassificationsForm: FormGroup;
  notesClassifications: any[] = [];

  activeDrawer = inject(NgbActiveOffcanvas);
  fb = inject(FormBuilder);
  dataService = inject(DataService);

  ngOnInit(): void {
    this.initForm();
    if (!this.notesClassifications?.length) {
      this.getNotesClassifications();
      return;
    }
    this.notesClassifications.forEach((classification) => {
      this.addNewClassification({
        ...classification,
        InvoiceId: classification.SaleInvoiceId,
      });
    });
  }

  getNotesClassifications(): void {
    firstValueFrom(
      this.dataService
        .get(`${notesClassificationsApi}/GetAllInvoiceNotes`)
        .pipe(
          tap((res) => {
            if (res?.IsSuccess) {
              if (res.Obj?.length) {
                res.Obj.forEach((obj: any) => {
                  this.addNewClassification({
                    NoteSubject: obj.NameAr,
                  });
                });
              }
            }
          })
        )
    );
  }

  initForm(): void {
    this.notesClassificationsForm = this.fb.group({
      invNotesDto: this.fb.array([]),
    });
  }

  get classificationsArray(): FormArray {
    return this.notesClassificationsForm.get('invNotesDto') as FormArray;
  }

  addNewClassification(value?: any) {
    if (value) {
      this.classificationsArray.push(this.newClassification(value));
      return;
    }
    this.classificationsArray.push(this.newClassification());
  }

  newClassification(value?: any) {
    let id;
    let invoiceId;
    let noteText;
    let noteSubject;
    if (value) {
      id = value.Id;
      invoiceId = value?.InvoiceId;
      noteText = value.NoteText;
      noteSubject = value.NoteSubject;
    }
    return this.fb.group({
      id: [id],
      noteText: [noteText],
      noteSubject: [noteSubject],
      invoiceId: [invoiceId],
    });
  }

  submit(): void {
    this.activeDrawer.close(this.notesClassificationsForm.value.invNotesDto);
  }
}
