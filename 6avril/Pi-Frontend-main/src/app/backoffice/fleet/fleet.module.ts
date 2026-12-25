import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { FleetComponent } from './fleet.component';
import { FleetAddComponent } from './fleet-add/fleet-add.component';
import { ProposalsComponent } from './proposals/proposals.component';
import { FleetRoutingModule } from './fleet-routing.module';

@NgModule({
  declarations: [
    FleetComponent,
    FleetAddComponent,
    ProposalsComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    FleetRoutingModule
  ]
})
export class FleetModule {}
