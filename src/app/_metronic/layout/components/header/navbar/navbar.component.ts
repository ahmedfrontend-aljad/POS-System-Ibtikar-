import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { HelpersService } from '@services/helpers.service';
import { LayoutService } from '../../../core/layout.service';
import { Component, inject, Input, OnInit } from '@angular/core';
import { UserInnerComponent } from 'src/app/_metronic/partials/layout/extras/dropdown-inner/user-inner/user-inner.component';
import { ThemeModeSwitcherComponent } from 'src/app/_metronic/partials/layout/theme-mode-switcher/theme-mode-switcher.component';

@Component({
  standalone: true,
  imports: [
    FormsModule,
    CommonModule,
    UserInnerComponent,
    ThemeModeSwitcherComponent,
  ],
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  styleUrls: ['./navbar.component.scss'],
})
export class NavbarComponent implements OnInit {
  model: any;
  doc = document;
  @Input() isRtl: boolean;
  @Input() appHeaderDefaulMenuDisplay: boolean;
  btnIconClass: string = 'svg-icon-1';
  itemClass: string = 'ms-1 ms-lg-3';
  userAvatarClass: string = 'symbol-35px symbol-md-40px';
  btnClass: string =
    'btn btn-icon btn-custom btn-icon-muted btn-active-light btn-active-color-primary w-35px h-35px w-md-40px h-md-40px';

  layout = inject(LayoutService);
  helpers = inject(HelpersService);

  ngOnInit(): void {
    this.model = this.layout.getLayoutConfig(
      this.layout.getBaseLayoutTypeFromLocalStorage()
    );
  }

  fullScreenToggle(): void {
    const element = document.documentElement;
    if (this.doc.fullscreenElement) {
      this.exitFullscreen();
    } else {
      this.requestFullscreen(element);
    }
  }

  requestFullscreen(element: HTMLElement): void {
    if (element.requestFullscreen) {
      element.requestFullscreen();
    } else if ((element as any).mozRequestFullScreen) {
      (element as any).mozRequestFullScreen();
    } else if ((element as any).webkitRequestFullscreen) {
      (element as any).webkitRequestFullscreen();
    } else if ((element as any).msRequestFullscreen) {
      (element as any).msRequestFullscreen();
    }
  }

  exitFullscreen(): void {
    if (this.doc.exitFullscreen) {
      this.doc.exitFullscreen();
    } else if ((this.doc as any).mozCancelFullScreen) {
      (this.doc as any).mozCancelFullScreen();
    } else if ((this.doc as any).webkitExitFullscreen) {
      (this.doc as any).webkitExitFullscreen();
    } else if ((this.doc as any).msExitFullscreen) {
      (this.doc as any).msExitFullscreen();
    }
  }
}
