// src/app/frontoffice/diagnostic/diagnostic.module.ts

import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { DiagnosticRoutingModule } from './diagnostic-routing.module';
import { DiagnosticComponent } from './pages/diagnostic/diagnostic.component';
import { DiagnosticAddComponent } from './pages/diagnostic-add/diagnostic-add.component';
import { DiagnosticDetailComponent } from './pages/diagnostic-detail/diagnostic-detail.component';

@NgModule({
  declarations: [
    DiagnosticComponent,
    DiagnosticAddComponent,
    DiagnosticDetailComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    DiagnosticRoutingModule
  ]
})
export class DiagnosticModule { }