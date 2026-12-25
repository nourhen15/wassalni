export interface Schedule {
  id: number;
  availableSeats: number;
  price: number;
  departureTime: string;
  arrivalTime: string;
  route: {
    distanceKm: number;
    id: number;
    departureCity: string;
    arrivalCity: string;
  };

  bus: {
    id: number;
    capacity: number;
    plateNumber: string;
  };
}
