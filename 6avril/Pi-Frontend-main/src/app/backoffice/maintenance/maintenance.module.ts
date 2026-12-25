import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

import { MaintenanceComponent } from './maintenance.component';
import { FilterPipe } from './filter.pipe';
import { MaintenanceRoutingModule } from './maintenance-routing.module';
import { MaintenanceReportComponent } from './maintenance-report/maintenance-report.component';
import { HttpClientModule } from '@angular/common/http';

@NgModule({
  declarations: [
    MaintenanceComponent,
    FilterPipe,
    MaintenanceReportComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    HttpClientModule,
    MaintenanceRoutingModule
  ]
})
export class MaintenanceModule { }
