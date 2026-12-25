export enum ReclamationType {
  DELAY = 'DELAY',
  SEAT_ISSUE = 'SEAT_ISSUE',
  CLEANLINESS = 'CLEANLINESS',
  STAFF_BEHAVIOR = 'STAFF_BEHAVIOR',
  TECHNICAL_PROBLEM = 'TECHNICAL_PROBLEM',
  PAYMENT = 'PAYMENT'
}

export enum ReclamationStatus {
  OPEN = 'OPEN',
  IN_PROGRESS = 'IN_PROGRESS',
  CLOSED = 'CLOSED'
}

export enum ReclamationPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT'
}

export enum EtatMoteur {
  BON = 'BON',
  MOYEN = 'MOYEN',
  MAUVAIS = 'MAUVAIS'
}

export enum EtatPneu {
  BON = 'BON',
  MOYEN = 'MOYEN',
  USURE = 'USURE'
}

export enum NiveauHuile {
  NORMAL = 'NORMAL',
  FAIBLE = 'FAIBLE',
  CRITIQUE = 'CRITIQUE'
}

export enum StatutMaintenance {
  PLANIFIEE = 'PLANIFIEE',
  EN_COURS = 'EN_COURS',
  TERMINEE = 'TERMINEE',
  ANNULEE = 'ANNULEE'
}

export enum TypeMaintenance {
  PREVENTIVE = 'PREVENTIVE',
  CORRECTIVE = 'CORRECTIVE',
  URGENTE = 'URGENTE'
}
