export interface Employee {

  id?: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  company?:{
      department:string;
  };
  address?:{
      address:string;
      city:string;
      state:string;
  };

}