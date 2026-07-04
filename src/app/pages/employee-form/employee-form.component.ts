import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { EmployeeService } from '../../core/services/employee.service';
import { SnackbarService } from '../../core/services/snackbar.service';

@Component({
  selector: 'app-employee-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatButtonModule
  ],
  templateUrl: './employee-form.component.html',
  styleUrls: ['./employee-form.component.scss']
})
export class EmployeeFormComponent implements OnInit {

  employeeForm!: FormGroup;
  employeeId!: number;
  isEditMode = false;

  departments: any[] = [];
  
  constructor(
    private fb: FormBuilder,
    private employeeService: EmployeeService,
    private snackbar: SnackbarService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

ngOnInit(): void {
  this.initializeForm();

  this.employeeId = Number(this.route.snapshot.paramMap.get('id'));

  this.isEditMode = !!this.employeeId; // move here

  this.employeeService.getEmployees().subscribe({
    next: (response) => {

      this.departments = [
        ...new Set(response.users.map((u: any) => u.company.department))
      ].sort();

      if (this.isEditMode) {
        this.loadEmployee();
      }

    }
  });
}
  initializeForm(): void {
    this.employeeForm = this.fb.group({
      firstName: ['', Validators.required],
      lastName: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.required, Validators.pattern(/^[0-9+\-\s]{10,15}$/)]],
      department: ['', Validators.required],
      joiningDate: ['', Validators.required],
      salary: ['', [Validators.required, Validators.min(1000)]],
      address: ['']
    });
  }

 loadEmployee(): void {

  // First check navigation state
  const stateEmployee = history.state.employee;

  if (stateEmployee) {

    this.employeeForm.patchValue({
      firstName: stateEmployee.firstName,
      lastName: stateEmployee.lastName,
      email: stateEmployee.email,
      phone: stateEmployee.phone,
      department: stateEmployee.department ?? stateEmployee.company?.department,
      joiningDate: stateEmployee.birthDate,
      salary: this.getStoredSalary(stateEmployee.id),
      address: this.formatAddress(stateEmployee.address)
    });

    return;
  }

  // Local employee
  if (this.employeeId > 30) {

    const employees = JSON.parse(
      localStorage.getItem('localEmployees') || '[]'
    );

    const employee = employees.find((e: any) => e.id === this.employeeId);

    if (employee) {

      this.employeeForm.patchValue({
        firstName: employee.firstName,
        lastName: employee.lastName,
        email: employee.email,
        phone: employee.phone,
        department: employee.company.department,
        joiningDate: employee.birthDate,
        salary: employee.salary,
        address: employee.address
      });

      return;
    }
  }

  // API employee
  this.employeeService.getEmployee(this.employeeId).subscribe({

    next: (employee) => {

      const department = employee.company.department;

      if (!this.departments.includes(department)) {
        this.departments.push(department);
        this.departments.sort();
      }

      this.employeeForm.patchValue({

        firstName: employee.firstName,
        lastName: employee.lastName,
        email: employee.email,
        phone: employee.phone,
        department,
        joiningDate: employee.birthDate,
        salary: this.getStoredSalary(employee.id),
        address: this.formatAddress(employee.address)

      });

    },

    error: () => {
      this.snackbar.error('Failed to load employee.');
    }

  });

}

  onSubmit(): void {
    if (this.employeeForm.invalid) {
      this.employeeForm.markAllAsTouched();
      return;
    }

    const formValue = this.employeeForm.value;

 const payload = {
    id: this.employeeId,
    firstName: formValue.firstName,
    lastName: formValue.lastName,
    email: formValue.email,
    phone: formValue.phone,
    birthDate: formValue.joiningDate,
    salary: Number(formValue.salary),
    company: {
      department: formValue.department
    },
    address: formValue.address
  };

   localStorage.setItem(
    'salary_' + this.employeeId,
    String(formValue.salary || 0)
  );
  //    if (payload.salary) {
  //   localStorage.setItem('salary_' + (this.employeeId || Date.now()), String(payload.salary));
  // }

    if (this.isEditMode) {
      this.updateEmployee(payload);
    } else {
      this.addEmployee(payload);
    }
  }

  // addEmployee(payload: any): void {
  //   const id = Date.now(); 

  // localStorage.setItem('salary_' + id, String(payload.salary));
  //  const employeeToSend = {
  //   id,
  //   ...payload,
  //    birthDate: payload.birthDate 
  // };

  // this.employeeService.addEmployee(employeeToSend).subscribe({
  //   next: (employee) => {

  //     this.snackbar.success('Employee added successfully.');

  //     this.router.navigate(['/employees'], {
  //       state: { employee: employeeToSend }
  //     });

  //   },
  //     error: () => {
  //       this.snackbar.error('Failed to add employee.');
  //     }
  //   });
  // }
  addEmployee(payload: any): void {

  const id = Date.now();

  const employeeToSend = {
    id,
    ...payload
  };

  // Save salary
  localStorage.setItem(
    'salary_' + id,
    String(payload.salary)
  );

  // Save employee locally
  const employees = JSON.parse(
    localStorage.getItem('localEmployees') || '[]'
  );

  employees.push(employeeToSend);

  localStorage.setItem(
    'localEmployees',
    JSON.stringify(employees)
  );

  this.employeeService.addEmployee(employeeToSend).subscribe({

    next: () => {

      this.snackbar.success('Employee added successfully.');

      this.router.navigate(['/employees'], {
        state: { employee: employeeToSend }
      });

    },

    error: () => {
      this.snackbar.error('Failed to add employee.');
    }

  });

}

updateEmployee(payload: any): void {

  localStorage.setItem(
    'salary_' + this.employeeId,
    String(payload.salary)
  );

  // Local employee
  if (this.employeeId > 30) {

    const employees = JSON.parse(
      localStorage.getItem('localEmployees') || '[]'
    );

    const index = employees.findIndex(
      (e: any) => e.id === this.employeeId
    );

    const updated = {
      id: this.employeeId,
      ...payload
    };

    if (index !== -1) {
      employees[index] = updated;
    }

    localStorage.setItem(
      'localEmployees',
      JSON.stringify(employees)
    );

    this.snackbar.success('Employee updated successfully.');

    this.router.navigate(['/employees'], {
      state: { employee: updated }
    });

    return;
  }

  // API employee
  this.employeeService.updateEmployee(this.employeeId, payload).subscribe({

    next: () => {

      const updated = {
        id: this.employeeId,
        ...payload
      };

      this.snackbar.success('Employee updated successfully.');

      this.router.navigate(['/employees'], {
        state: { employee: updated }
      });

    },

    error: () => {
      this.snackbar.error('Failed to update employee.');
    }

  });

}

  resetForm(): void {
    this.employeeForm.reset();
  }

cancel(): void {
  this.router.navigate(['/employees']);
}

  get f() {
    return this.employeeForm.controls;
  }

formatAddress(addr: any): string {
  if (!addr) return '';

  if (typeof addr === 'string') return addr;

  return [addr.address, addr.city, addr.state]
    .filter(Boolean)
    .join(', ');
}

getStoredSalaryFromLocal(id: number): number {
  const stored = localStorage.getItem('salary_' + id);
  return stored ? Number(stored) : 0;
}

getStoredSalary(id: number): number {
  const stored = localStorage.getItem('salary_' + id);
  return stored ? Number(stored) : 0;
}

}