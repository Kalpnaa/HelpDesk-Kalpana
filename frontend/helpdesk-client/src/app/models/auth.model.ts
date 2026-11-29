export interface RegisterRequest
{
    fullname : string;
    email :string;
    password : string;
}

export interface LoginRequest
{
    email: string;
    password : string;
}

export interface RegisterResponse
{
    fullname : string;
    email : string;
    password : string;
}
export interface LoginResponse
{
    id: number;
    fullName : string;
    email: string;
    role : string;
    token : string;
}

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  role: string;
}

export interface UserData {
  id: number;
  fullName: string;
  email: string;
  role: string;
}