
export interface SignupUserService {
  name: string;
  email: string;
  password: string;
  role?: "attendee" | "organizer";
}



export interface SignupRepositoryPayload {
    name : string,
    email : string,
    passwordHash : string,
    role : "attendee" | "organizer" 
}