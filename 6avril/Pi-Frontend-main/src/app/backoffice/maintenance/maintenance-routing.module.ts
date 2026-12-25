import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { MaintenanceComponent } from './maintenance.component';
import { MaintenanceReportComponent } from './maintenance-report/maintenance-report.component';

const routes: Routes = [
  { path: '', component: MaintenanceComponent },
    { path: 'report', component: MaintenanceReportComponent }

];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class MaintenanceRoutingModule { }
