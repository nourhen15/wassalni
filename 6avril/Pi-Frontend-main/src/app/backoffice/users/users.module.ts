import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { UsersComponent } from './users.component';
import { UserDetailsComponent } from './user-details/user-details.component';
import { SharedModule } from '../../shared/shared.module';

const routes: Routes = [
  { path: '', component: UsersComponent },
  { path: ':id', component: UserDetailsComponent }
];

@NgModule({
  declarations: [
    UsersComponent,
    UserDetailsComponent
  ],
  imports: [
    CommonModule, 
    FormsModule, 
    SharedModule,
    RouterModule.forChild(routes)
  ]
})
export class UsersModule { }