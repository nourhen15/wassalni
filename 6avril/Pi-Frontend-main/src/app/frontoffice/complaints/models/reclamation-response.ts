export interface ReclamationResponse {
  id?: string; // UUID as string
  reclamationId: string; // UUID as string
  adminId?: string; // UUID as string
  response: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ReclamationResponseDTO {
  id?: string; // UUID as string
  reclamationId: string; // UUID as string
  adminId?: string; // UUID as string
  response: string;
  createdAt?: string;
  updatedAt?: string;
}
