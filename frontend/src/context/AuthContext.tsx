import { createContext, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { api } from '../lib/api';
type User = { id: string; name: string; email: string };
type AuthValue = { user: User | null; loading: boolean; login: (email: string, password: string) => Promise<void>; register: (name: string, email: string, password: string) => Promise<void>; logout: () => void };
const AuthContext = createContext<AuthValue | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) {
 const [user,setUser]=useState<User|null>(()=>{try{return JSON.parse(localStorage.getItem('sf_user')||'null')}catch{return null}}); const [loading]=useState(false);
 const save=(data:any)=>{localStorage.setItem('sf_token',data.token);localStorage.setItem('sf_user',JSON.stringify(data.user));setUser(data.user)};
 const login=async(email:string,password:string)=>save((await api.post('/auth/login',{email,password})).data);
 const register=async(name:string,email:string,password:string)=>save((await api.post('/auth/register',{name,email,password})).data);
 const logout=()=>{localStorage.removeItem('sf_token');localStorage.removeItem('sf_user');setUser(null)};
 const value=useMemo(()=>({user,loading,login,register,logout}),[user,loading]); return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth(){const value=useContext(AuthContext);if(!value)throw new Error('useAuth must be inside AuthProvider');return value}
