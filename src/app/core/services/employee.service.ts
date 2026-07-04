import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn:'root'
})

export class EmployeeService {

  private api = environment.apiUrl;
  
  constructor(private http:HttpClient){

  }

  getEmployees():Observable<any>{
    return this.http.get<any>(this.api);
  }

  getEmployee(id:number):Observable<any>{
    return this.http.get<any>(`${this.api}/${id}`);
  }

  searchEmployee(name:string):Observable<any>{
    return this.http.get<any>(`${this.api}/search?q=${name}`);
  }

  filterDepartment(department:string):Observable<any>{
    return this.http.get<any>(
      `${this.api}/filter?key=company.department&value=${department}`
    );
  }

  addEmployee(employee:any):Observable<any>{
    return this.http.post<any>(`${this.api}/add`,employee);
  }

  updateEmployee(id:number,employee:any):Observable<any>{
    return this.http.put<any>(`${this.api}/${id}`,employee);
  }

  deleteEmployee(id:number):Observable<any>{
    return this.http.delete<any>(`${this.api}/${id}`);

  }

}