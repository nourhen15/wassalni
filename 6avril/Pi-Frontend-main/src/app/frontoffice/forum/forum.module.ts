import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

import { ForumComponent } from './forum.component';
import { ForumRoutingModule } from './forum-routing.module';
import { SharedModule } from '../../shared/shared.module';
import {FormsModule} from "@angular/forms";

@NgModule({
  declarations: [
    ForumComponent
  ],

  imports: [
    CommonModule,
    RouterModule,
    ForumRoutingModule,
    SharedModule,
     FormsModule
  ]

})
export class ForumModule { }