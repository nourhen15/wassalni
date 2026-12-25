import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-tickets',
  templateUrl: './tickets.component.html',
  styleUrls: ['./tickets.component.css']
})
export class TicketsComponent implements OnInit {
  searchQuery = '';
  tickets: any[] = [];
  selectedTicket: any = null;
  showDetail = false;

private apiUrl = 'http://localhost:9090/api/v1/tickets';

  constructor(private http: HttpClient) {}

  ngOnInit() {
    this.loadTickets();
  }

  loadTickets() {
    this.http.get<any[]>(this.apiUrl).subscribe({
      next: (res) => this.tickets = res,
      error: (err) => console.error(err)
    });
  }

  viewDetail(id: string) {
    this.http.get<any>(`${this.apiUrl}/${id}`).subscribe({
      next: (res) => { this.selectedTicket = res; this.showDetail = true; },
      error: (err) => console.error(err)
    });
  }

  closeDetail() {
    this.showDetail = false;
    this.selectedTicket = null;
  }

  deleteTicket(id: string) {
    if (!confirm('Delete this ticket permanently?')) return;
    this.http.delete(`${this.apiUrl}/${id}`).subscribe({
      next: () => { this.loadTickets(); this.closeDetail(); },
      error: (err) => console.error(err)
    });
  }

  getStatusColor(status: string): string {
    const colors: { [key: string]: string } = {
      ISSUED: 'badge-info',
      USED: 'badge-success',
      CANCELLED: 'badge-secondary'
    };
    return colors[status] || 'badge-secondary';
  }

  // Pagination
  pageSize = 8;
  currentPage = 1;

  get filteredTickets(): any[] {
    if (!this.searchQuery) return this.tickets;
    const q = this.searchQuery.toLowerCase();
    return this.tickets.filter(t =>
      t.id?.toLowerCase().includes(q) ||
      t.status?.toLowerCase().includes(q)
    );
  }

  get pagedTickets(): any[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.filteredTickets.slice(start, start + this.pageSize);
  }

  get totalPages(): number {
    return Math.ceil(this.filteredTickets.length / this.pageSize);
  }

  get pages(): number[] {
    return Array.from({ length: this.totalPages }, (_, i) => i + 1);
  }

  goToPage(page: number) {
    if (page < 1 || page > this.totalPages) return;
    this.currentPage = page;
  }
}
