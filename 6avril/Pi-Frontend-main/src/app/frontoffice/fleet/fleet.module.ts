import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

import { FleetRoutingModule }       from './fleet-routing.module';
import { FleetComponent }           from './pages/fleet/fleet.component';
import { RouteMapComponent }        from './pages/route-map/route-map.component';
import { DriverDashboardComponent } from './pages/driver-dashboard/driver-dashboard.component';
import { TrackTripComponent }       from './pages/track-trip/track-trip.component';

@NgModule({
  declarations: [
    FleetComponent,
    RouteMapComponent,
    DriverDashboardComponent,
    TrackTripComponent
  ],
  imports: [
    CommonModule,
    FleetRoutingModule,
    FormsModule,
    RouterModule,
    ReactiveFormsModule
  ]
})
export class FleetModule {}
