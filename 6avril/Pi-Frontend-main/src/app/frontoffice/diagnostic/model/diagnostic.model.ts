export enum EtatMoteur  { OK = 'OK', PROBLEME = 'PROBLEME', PANNE = 'PANNE' }
export enum EtatPneu    { BON = 'BON', MOYEN = 'MOYEN', MAUVAIS = 'MAUVAIS' }
export enum NiveauHuile { NORMAL = 'NORMAL', MOYEN = 'MOYEN', BAS = 'BAS' }
export enum StatutMaintenance { EN_ATTENTE='EN_ATTENTE', EN_COURS='EN_COURS', TERMINE='TERMINE' }
export enum TypeMaintenance   { PREVENTIVE='PREVENTIVE', CORRECTIVE='CORRECTIVE', URGENTE='URGENTE' }

export interface DiagnosticDTO {
  busId: Number; kilometrage: number;
  etatPneu: EtatPneu; etatMoteur: EtatMoteur; niveauHuile: NiveauHuile; remarque?: string;
}
export interface DiagnosticResponse {
  id: string; busId: Number; kilometrage: number;
  etatPneu: EtatPneu; etatMoteur: EtatMoteur; niveauHuile: NiveauHuile;
  remarque?: string; dateDiagnostic: string; scoreSante?: number;
}
export interface MaintenanceDTO {
  busId: Number; diagnosticId?: string; type: TypeMaintenance; description: string;
}
export interface MaintenanceResponse {
  id: string; busId: Number; diagnosticId?: string; type: TypeMaintenance;
  description: string; statut: StatutMaintenance;
  dateCreation: string; dateDebut?: string; dateFin?: string;
}

// ─── Helpers nommés exactement comme le detail les importe ────
export function scoreClass(score?: number): string {
  if (score == null) return 'score-unknown';
  if (score >= 80) return 'score-good';
  if (score >= 50) return 'score-medium';
  return 'score-critical';
}
export function labelMoteur(v: string): string {
  return ({OK:'OK', PROBLEME:'Problème', PANNE:'Panne'} as Record<string,string>)[v] ?? v;
}
export function labelPneu(v: string): string {
  return ({BON:'Bon', MOYEN:'Moyen', MAUVAIS:'Mauvais'} as Record<string,string>)[v] ?? v;
}
export function labelHuile(v: string): string {
  return ({NORMAL:'Normal', MOYEN:'Moyen', BAS:'Bas'} as Record<string,string>)[v] ?? v;
}