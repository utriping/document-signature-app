import { Navigate, Outlet } from 'react-router-dom'; import { useAuth } from '../context/AuthContext';
export default function Protected(){const {user,loading}=useAuth();if(loading)return <div className="p-10">Loading…</div>;return user?<Outlet/>:<Navigate to="/login" replace/>}
