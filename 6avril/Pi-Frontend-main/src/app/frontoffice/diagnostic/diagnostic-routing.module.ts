import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { DiagnosticComponent } from './pages/diagnostic/diagnostic.component';
import { DiagnosticAddComponent } from './pages/diagnostic-add/diagnostic-add.component';
import { DiagnosticDetailComponent } from './pages/diagnostic-detail/diagnostic-detail.component';

const routes: Routes = [
  { path: '', component: DiagnosticComponent },
  { path: 'add', component: DiagnosticAddComponent },
  { path: 'detail/:id', component: DiagnosticDetailComponent }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class DiagnosticRoutingModule { }