import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, from, throwError } from 'rxjs';
import { catchError, map, switchMap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class WebAuthnService {
  private apiUrl = `${environment.apiBaseUrl}/api/v1/auth/webauthn`;

  constructor(private http: HttpClient, private authService: AuthService) {}

  /**
   * Start the registration ceremony
   */
  register(): Observable<any> {
    return this.http.get(`${this.apiUrl}/register/options`).pipe(
      switchMap((options: any) => this.createCredential(options)),
      switchMap((credential: any) => this.finishRegistration(credential))
    );
  }

  /**
   * Start the authentication ceremony
   */
  login(): Observable<any> {
    return this.http.get(`${this.apiUrl}/login/options`).pipe(
      switchMap((options: any) => this.getAssertion(options)),
      switchMap((assertion: any) => this.finishLogin(assertion))
    );
  }

  private createCredential(options: any): Observable<any> {
    const creationOptions: PublicKeyCredentialCreationOptions = {
      challenge: this.base64URLToBuffer(options.challenge),
      rp: {
        name: options.rpName,
        id: options.rpId
      },
      user: {
        id: this.base64URLToBuffer(options.userHandle),
        name: options.userName,
        displayName: options.userDisplayName
      },
      pubKeyCredParams: [
        { alg: -7, type: 'public-key' }, // ES256
        { alg: -257, type: 'public-key' } // RS256
      ],
      timeout: 60000,
      attestation: 'direct',
      excludeCredentials: options.excludeCredentials.map((id: string) => ({
        id: this.base64URLToBuffer(id),
        type: 'public-key'
      }))
    };

    return from(navigator.credentials.create({ publicKey: creationOptions })).pipe(
      catchError(err => throwError(() => new Error('Registration failed: ' + err.message)))
    );
  }

  private finishRegistration(credential: any): Observable<any> {
    const response = credential.response as AuthenticatorAttestationResponse;
    const body = {
      id: credential.id,
      rawId: this.bufferToBase64URL(credential.rawId),
      type: credential.type,
      response: {
        attestationObject: this.bufferToBase64URL(response.attestationObject),
        clientDataJSON: this.bufferToBase64URL(response.clientDataJSON)
      }
    };

    return this.http.post(`${this.apiUrl}/register/finish`, JSON.stringify(body), {
        headers: { 'Content-Type': 'application/json' }
    });
  }

  private getAssertion(options: any): Observable<any> {
    const assertionOptions: PublicKeyCredentialRequestOptions = {
      challenge: this.base64URLToBuffer(options.challenge),
      rpId: options.rpId,
      allowCredentials: options.allowCredentials.map((id: string) => ({
        id: this.base64URLToBuffer(id),
        type: 'public-key'
      })),
      userVerification: 'preferred'
    };

    return from(navigator.credentials.get({ publicKey: assertionOptions })).pipe(
      catchError(err => throwError(() => new Error('Authentication failed: ' + err.message)))
    );
  }

  private finishLogin(assertion: any): Observable<any> {
    const response = assertion.response as AuthenticatorAssertionResponse;
    const body = {
      id: assertion.id,
      rawId: this.bufferToBase64URL(assertion.rawId),
      type: assertion.type,
      response: {
        authenticatorData: this.bufferToBase64URL(response.authenticatorData),
        clientDataJSON: this.bufferToBase64URL(response.clientDataJSON),
        signature: this.bufferToBase64URL(response.signature),
        userHandle: response.userHandle ? this.bufferToBase64URL(response.userHandle) : null
      }
    };

    return this.http.post<any>(`${this.apiUrl}/login/finish`, JSON.stringify(body), {
        headers: { 'Content-Type': 'application/json' }
    }).pipe(
      map(res => {
        // Use AuthService internal method (we need to make storeAuthData public or add a method)
        this.authService.storeAuthData(res); 
        return res;
      })
    );
  }

  // --- Helper Functions ---

  private base64URLToBuffer(base64url: string): ArrayBuffer {
    const base64 = base64url.replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (base64.length % 4)) % 4;
    const binStr = window.atob(base64 + '='.repeat(padLen));
    const len = binStr.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binStr.charCodeAt(i);
    }
    return bytes.buffer;
  }

  private bufferToBase64URL(buffer: ArrayBuffer): string {
    const bytes = new Uint8Array(buffer);
    let str = '';
    for (let i = 0; i < bytes.byteLength; i++) {
        str += String.fromCharCode(bytes[i]);
    }
    return window.btoa(str)
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=/g, '');
  }
}
