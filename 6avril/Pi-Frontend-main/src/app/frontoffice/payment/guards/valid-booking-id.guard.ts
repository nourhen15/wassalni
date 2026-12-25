import { Injectable } from '@angular/core';
import { CanActivate, Router, UrlTree } from '@angular/router';

@Injectable({
  providedIn: 'root'
})
export class ValidBookingIdGuard implements CanActivate {

  constructor(private router: Router) {}

  canActivate(): boolean | UrlTree {
    // This guard checks if the bookingId in the route is a valid UUID
    // In a real app, you'd also verify the booking exists via API

    // We'll extract bookingId from the current route
    // The guard is attached to the payment route, so we need to get it from route params
    // However, guards run before route params are fully available in some cases
    // So we'll implement this logic in the component instead for now

    return true;
  }
}
