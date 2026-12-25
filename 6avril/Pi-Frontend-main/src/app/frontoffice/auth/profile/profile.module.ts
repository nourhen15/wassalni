import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';
import { ProfileComponent } from './profile.component';
import { SessionHistoryComponent } from './session-history/session-history.component';
import { SharedModule } from '../../../shared/shared.module';

const routes: Routes = [
  { path: '', component: ProfileComponent }
];

@NgModule({
  declarations: [
    ProfileComponent,
    SessionHistoryComponent
  ],
  imports: [
    CommonModule, 
    FormsModule, 
    RouterModule.forChild(routes),
    SharedModule
  ],
  exports: [ProfileComponent]
})
export class ProfileModule { }