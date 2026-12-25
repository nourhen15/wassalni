import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { HttpClientModule } from '@angular/common/http';

import { ComplaintsComponent } from './complaints.component';
import { ComplaintsRoutingModule } from './complaints-routing.module';
import { MyComplaintsComponent } from './my-complaints/my-complaints.component';
import { SharedModule } from '../../shared/shared.module';

@NgModule({
  declarations: [
    ComplaintsComponent,
    MyComplaintsComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    HttpClientModule,
    RouterModule,
    ComplaintsRoutingModule,
    SharedModule
  ]
})
export class ComplaintsModule { }