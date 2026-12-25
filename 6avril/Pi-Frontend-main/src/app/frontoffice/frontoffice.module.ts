import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

import { FrontofficeRoutingModule } from './frontoffice-routing.module';
import { FrontLayoutComponent } from './layouts/front-layout.component';
import { HeaderComponent } from './components/header/header.component';
import { FooterComponent } from './components/footer/footer.component';
import { SharedModule } from '../shared/shared.module';
import { NotificationsModule } from './notifications/notifications.module';
import { TranslatePipe } from 'app/shared/pipes/translate.pipe';

@NgModule({
  declarations: [
    FrontLayoutComponent,
    HeaderComponent,
    FooterComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    FrontofficeRoutingModule,
    SharedModule,
    NotificationsModule,
    
      
  ]
})
export class FrontofficeModule { }
