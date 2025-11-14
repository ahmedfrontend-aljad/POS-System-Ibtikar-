import { Component, OnInit, TemplateRef } from '@angular/core';
import { ToastService } from '../../services/toast-service';
import { NgbToastModule } from '@ng-bootstrap/ng-bootstrap';
import { CommonModule } from '@angular/common';

@Component({
  standalone: true,
  imports: [NgbToastModule, CommonModule],
  selector: 'app-toasts-container',
  templateUrl: './toasts-container.component.html',
})
export class ToastsContainerComponent implements OnInit {
  constructor(public toastService: ToastService) {}

  ngOnInit(): void {}

  isTemplate(toast: any): any {
    return toast.textOrTpl instanceof TemplateRef;
  }
}
