import { Injectable } from '@angular/core';
import {
  HttpRequest,
  HttpHandler,
  HttpEvent,
  HttpInterceptor
} from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

function decodeJwt(token: string): any {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch (e) {
    console.error('Failed to decode JWT:', e);
    return null;
  }
}

@Injectable()
export class AuthInterceptor implements HttpInterceptor {

  private readonly TOKEN_KEY = 'auth_token';

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const token = localStorage.getItem(this.TOKEN_KEY);

    if (token && req.url.startsWith(environment.apiBaseUrl)) {
      const payload = decodeJwt(token);
      const userId = payload?.sub;

      const authReq = req.clone({
        setHeaders: {
          Authorization: `Bearer ${token}`,
          ...(userId && { 'X-User-Id': userId })
        }
      });
      return next.handle(authReq);
    }

    return next.handle(req);
  }
}
