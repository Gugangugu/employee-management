import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatSort, MatSortModule } from '@angular/material/sort';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';

import { EmployeeService } from '../../core/services/employee.service';
import { SnackbarService } from '../../core/services/snackbar.service';
import { DialogComponent } from '../../shared/dialog/dialog.component';

@Component({
  selector: 'app-employee-list',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatDialogModule
  ],
  templateUrl: './employee-list.component.html',
  styleUrls: ['./employee-list.component.scss']
})
export class EmployeeListComponent implements OnInit {

  displayedColumns = [
    'name',
    'email',
    'phone',
    'department',
    'joiningDate',
    'salary',
    'actions'
  ];

  dataSource = new MatTableDataSource<any>([]);
  employees: any[] = [];
  departments: string[] = [];

  searchText = '';
  selectedDepartment = '';

  @ViewChild(MatPaginator)
set matPaginator(paginator: MatPaginator) {
  if (paginator) {
    this.paginator = paginator;
    this.dataSource.paginator = paginator;
  }
}

paginator!: MatPaginator;
  @ViewChild(MatSort)
set matSort(sort: MatSort) {
  if (sort) {
    this.sort = sort;
    this.dataSource.sort = sort;
  }
}

sort!: MatSort;

  constructor(
    private employeeService: EmployeeService,
    private router: Router,
    private dialog: MatDialog,
    private snackbar: SnackbarService
  ) {}

  ngOnInit(): void {
    this.loadEmployees();
  }

 loadEmployees(): void {

  // this.employeeService.getEmployees().subscribe({
  //   next: (response) => {

  //     this.employees = response.users.map((emp: any) => ({
  //       id: emp.id,
  //       name: `${emp.firstName} ${emp.lastName}`,
  //       firstName: emp.firstName,
  //       lastName: emp.lastName,
  //       email: emp.email,
  //       phone: emp.phone,
  //       department: emp.company.department,
  //       joiningDate: emp.birthDate,

  //       salary: this.getStoredSalary(emp.id),

  //       address: this.formatAddress(emp.address)
        
  //     }));
    this.employeeService.getEmployees().subscribe({
   next: (response) => {

      this.employees = response.users.map((emp: any) => ({

        id: emp.id,
        name: `${emp.firstName} ${emp.lastName}`,
        firstName: emp.firstName,
        lastName: emp.lastName,
        email: emp.email,
        phone: emp.phone,
        department: emp.company.department,
        joiningDate: emp.birthDate,
        salary: this.getStoredSalary(emp.id),
        address: this.formatAddress(emp.address)
      }));

      const localEmployees = JSON.parse(
  localStorage.getItem('localEmployees') || '[]'
);

this.employees.push(
  ...localEmployees.map((emp: any) => ({
    id: emp.id,
    name: `${emp.firstName} ${emp.lastName}`,
    firstName: emp.firstName,
    lastName: emp.lastName,
    email: emp.email,
    phone: emp.phone,
    department: emp.company.department,
    joiningDate: emp.birthDate,
    salary: this.getStoredSalary(emp.id),
    address: emp.address
  }))
);

  const stateEmployee = history.state.employee;

if (stateEmployee) {

  const normalized = {
    ...stateEmployee,
    name: `${stateEmployee.firstName} ${stateEmployee.lastName}`,

    department: stateEmployee.company?.department ?? stateEmployee.department,

    joiningDate: stateEmployee.birthDate ?? stateEmployee.joiningDate,
    salary: stateEmployee.salary,

    address: this.formatAddress(stateEmployee.address)
  };

  localStorage.setItem(
    'salary_' + normalized.id,
    String(normalized.salary || 0)
  );

  const index = this.employees.findIndex(e => e.id === normalized.id);

  if (index !== -1) {
    this.employees[index] = {
      ...this.employees[index],
      ...normalized
    };
  } else {
    this.employees.unshift({
      ...normalized,
      id: normalized.id ?? Date.now()
    });
  }
}
      this.departments = [
        ...new Set(this.employees.map(emp => emp.department))
      ].sort();

      this.applyFilters();
    },

    error: () => {
      this.snackbar.error('Unable to load employees');
    }
  });
}

  formatAddress(addr: any): string {
  if (!addr) return '';

  if (typeof addr === 'string') return addr;

  return [addr.address, addr.city, addr.state]
    .filter(Boolean)
    .join(', ');
}

  addEmployee(): void {
    this.router.navigate(['/add-employee']);
  }

  editEmployee(employee: any): void {
  this.router.navigate(['/edit-employee', employee.id], {
    state: { employee }
  });
}

getSalary(id: number): number {
    const stored = localStorage.getItem('salary_' + id);
    if (stored) return Number(stored);

    const random = Math.floor(Math.random() * 50000) + 30000;
    localStorage.setItem('salary_' + id, String(random));
    return random;
  }

  getStoredSalary(id: number): number {
  const stored = localStorage.getItem('salary_' + id);
  return stored ? Number(stored) : 0;
}

deleteEmployee(employee: any): void {

  const isNewEmployee = employee.id > 30;
  const removeLocal = () => {
    this.employees = this.employees.filter(e => e.id !== employee.id);
    this.applyFilters();
    this.snackbar.success('Employee deleted successfully');
  };

  const dialogRef = this.dialog.open(DialogComponent, {
    width: '350px',
    data: { name: employee.name }
  });

  dialogRef.afterClosed().subscribe(result => {

    if (!result) return;

    if (isNewEmployee) {
      removeLocal();
      return;
    }

    this.employeeService.deleteEmployee(employee.id).subscribe({
      next: () => removeLocal(),
      error: () => this.snackbar.error('Unable to delete employee')
    });

  });
}

  searchEmployee(event: Event): void {

    const input = event.target as HTMLInputElement;

    this.searchText = input.value.trim().toLowerCase();

    this.applyFilters();

  }

  filterDepartment(event: Event): void {

    const select = event.target as HTMLSelectElement;

    this.selectedDepartment = select.value;

    this.applyFilters();

  }

  sortByName(): void {

    this.dataSource.data = [...this.dataSource.data].sort((a, b) =>
      a.name.localeCompare(b.name)
    );

    this.paginator.firstPage();

  }

  applyFilters(): void {

    let filtered = [...this.employees];

    if (this.searchText) {
      filtered = filtered.filter(emp =>
        emp.name.toLowerCase().includes(this.searchText)
      );
    }

    if (this.selectedDepartment) {
      filtered = filtered.filter(emp =>
        emp.department === this.selectedDepartment
      );
    }

    this.dataSource.data = filtered;

    if (this.paginator) {
      this.paginator.firstPage();
    }
  }

}