import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { FleetComponent }           from './pages/fleet/fleet.component';
import { RouteMapComponent }        from './pages/route-map/route-map.component';
import { DriverDashboardComponent } from './pages/driver-dashboard/driver-dashboard.component';
import { TrackTripComponent }       from './pages/track-trip/track-trip.component';

const routes: Routes = [
  { path: '',            component: FleetComponent           },
  { path: 'map',         component: RouteMapComponent        },
  { path: 'my-schedule', component: DriverDashboardComponent },
  { path: 'track-trip',  component: TrackTripComponent       }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class FleetRoutingModule {}
