package com.pi.fleetservice.dto;

import java.time.LocalDateTime;

public class ScheduleDTO {

    private Long id;
    private int availableSeats;
    private double price;
    private Long busId;
    private Long routeId;
    private LocalDateTime departureTime;
    private LocalDateTime arrivalTime;// needed by booking-service for cancel deadline


    public ScheduleDTO(Long id, int availableSeats, double price,
                       Long busId, Long routeId, LocalDateTime departureTime, LocalDateTime arrivalTime) {
        this.id = id;
        this.availableSeats = availableSeats;
        this.price = price;
        this.busId = busId;
        this.routeId = routeId;
        this.departureTime = departureTime;
        this.arrivalTime = arrivalTime;
    }

    public Long getId() { return id; }
    public int getAvailableSeats() { return availableSeats; }
    public double getPrice() { return price; }
    public Long getBusId() { return busId; }
    public Long getRouteId() { return routeId; }
    public LocalDateTime getDepartureTime() { return departureTime; }
    public LocalDateTime getArrivalTime() { return arrivalTime; }

    public void setId(Long id) { this.id = id; }
    public void setAvailableSeats(int availableSeats) { this.availableSeats = availableSeats; }
    public void setPrice(double price) { this.price = price; }
    public void setBusId(Long busId) { this.busId = busId; }
    public void setRouteId(Long routeId) { this.routeId = routeId; }
    public void setDepartureTime(LocalDateTime departureTime) { this.departureTime = departureTime; }
    public void setArrivalTime(LocalDateTime arrivalTime) { this.arrivalTime = arrivalTime; }
}