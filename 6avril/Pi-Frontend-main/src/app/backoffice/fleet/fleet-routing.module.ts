import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';

import { FleetComponent } from './fleet.component';
import { FleetAddComponent } from './fleet-add/fleet-add.component';
import { ProposalsComponent } from './proposals/proposals.component';

const routes: Routes = [
  { path: '', component: FleetComponent },
  { path: 'fleet-add', component: FleetAddComponent },
  { path: 'proposals', component: ProposalsComponent }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class FleetRoutingModule {}
