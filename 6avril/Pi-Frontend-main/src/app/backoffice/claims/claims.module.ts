import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { HttpClientModule } from '@angular/common/http';

import { ClaimsComponent } from './claims.component';
import { FilterPipe } from './filter.pipe';
import { ClaimsRoutingModule } from './claims-routing.module';

@NgModule({
  declarations: [
    ClaimsComponent,
    FilterPipe
  ],
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    HttpClientModule,
    ClaimsRoutingModule
  ]
  // CommentService est providedIn: 'root' — pas besoin de l'ajouter ici
})
export class ClaimsModule { }