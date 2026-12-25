import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-bookings',
  templateUrl: './bookings.component.html',
  styleUrls: ['./bookings.component.css']
})
export class BookingsComponent implements OnInit {
  searchQuery = '';
  bookings: any[] = [];
  
  // Modal
  selectedBooking: any = null;
  showDetail = false;

  private apiUrl = 'http://localhost:9090/api/v1/bookings';

  constructor(private http: HttpClient) {}

  ngOnInit() {
    this.loadBookings();
  }

  loadBookings() {
    this.http.get<any[]>(this.apiUrl).subscribe({
      next: (res) => this.bookings = res,
      error: (err) => console.error('Failed to load bookings', err)
    });
  }

  viewDetail(id: string) {
    this.http.get<any>(`${this.apiUrl}/${id}`).subscribe({
      next: (res) => {
        this.selectedBooking = res;
        this.showDetail = true;
      },
      error: (err) => console.error(err)
    });
  }

  closeDetail() {
    this.showDetail = false;
    this.selectedBooking = null;
  }

  updateStatus(id: string, status: string) {
    this.http.put<any>(`${this.apiUrl}/${id}`, { status }).subscribe({
      next: () => this.loadBookings(),
      error: (err) => console.error(err)
    });
  }

  cancelBooking(id: string) {
    if (!confirm('Cancel this booking?')) return;
    this.http.put<any>(`${this.apiUrl}/${id}/cancel`, {}).subscribe({
      next: () => this.loadBookings(),
      error: (err) => console.error(err)
    });
  }

  deleteBooking(id: string) {
    if (!confirm('Delete this booking permanently?')) return;
    this.http.delete(`${this.apiUrl}/${id}`).subscribe({
      next: () => this.loadBookings(),
      error: (err) => console.error(err)
    });
  }

  getStatusColor(status: string): string {
    const colors: { [key: string]: string } = {
      CONFIRMED: 'badge-success',
      PENDING: 'badge-warning',
      CANCELLED: 'badge-secondary',
      PAYMENT_FAILED: 'badge-danger'
    };
    return colors[status] || 'badge-secondary';
  }

  getStatusLabel(status: string): string {
    if (!status) return '';
    return status.charAt(0) + status.slice(1).toLowerCase();
  }

  // Pagination
  pageSize = 8;
  currentPage = 1;

  get totalPages(): number {
    return Math.ceil(this.filteredBookings.length / this.pageSize);
  }

  get filteredBookings(): any[] {
    if (!this.searchQuery) return this.bookings;
    const q = this.searchQuery.toLowerCase();
    return this.bookings.filter(b =>
      b.id?.toLowerCase().includes(q) ||
      b.status?.toLowerCase().includes(q) ||
      b.userId?.toLowerCase().includes(q)
    );
  }

  get pagedBookings(): any[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.filteredBookings.slice(start, start + this.pageSize);
  }

  goToPage(page: number) {
    if (page < 1 || page > this.totalPages) return;
    this.currentPage = page;
  }

  get pages(): number[] {
    return Array.from({ length: this.totalPages }, (_, i) => i + 1);
  }
}
