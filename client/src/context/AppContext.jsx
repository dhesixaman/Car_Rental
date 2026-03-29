import { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import toast from 'react-hot-toast';

const AppContext = createContext();

export const useAppContext = () => useContext(AppContext);

const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:5000';

export const AppContextProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [isOwner, setIsOwner] = useState(false);
  const [cars, setCars] = useState([]);
  const [pickupDate, setPickupDate] = useState('');
  const [returnDate, setReturnDate] = useState('');
  const [showLogin, setShowLogin] = useState(false);

  // Axios interceptor for auth header
  useEffect(() => {
    const interceptor = axios.interceptors.request.use(
      (config) => {
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    return () => axios.interceptors.request.eject(interceptor);
  }, [token]);

  // Fetch user data
  const fetchUser = async () => {
    try {
      const { data } = await axios.get(`${backendUrl}/api/user/data`);
      if (data.success) {
        setUser(data.user);
        setIsOwner(data.user.role === 'owner');
      }
    } catch (error) {
      console.error('Error fetching user:', error);
      if (error.response?.status === 401) {
        logout();
      }
    }
  };

  // Fetch all cars
  const fetchCars = async () => {
    try {
      const { data } = await axios.get(`${backendUrl}/api/user/cars`);
      if (data.success) {
        setCars(data.cars);
      }
    } catch (error) {
      console.error('Error fetching cars:', error);
    }
  };

  // Login
  const login = async (email, password) => {
    try {
      const { data } = await axios.post(`${backendUrl}/api/user/login`, { email, password });
      if (data.success) {
        setToken(data.token);
        setUser(data.user);
        setIsOwner(data.user.role === 'owner');
        localStorage.setItem('token', data.token);
        setShowLogin(false);
        toast.success(data.message);
        return true;
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Login failed');
      return false;
    }
  };

  // Register
  const registerUser = async (name, email, password) => {
    try {
      const { data } = await axios.post(`${backendUrl}/api/user/register`, { name, email, password });
      if (data.success) {
        setToken(data.token);
        setUser(data.user);
        setIsOwner(data.user.role === 'owner');
        localStorage.setItem('token', data.token);
        setShowLogin(false);
        toast.success(data.message);
        return true;
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Registration failed');
      return false;
    }
  };

  // Logout
  const logout = () => {
    setToken('');
    setUser(null);
    setIsOwner(false);
    localStorage.removeItem('token');
    toast.success('Logged out successfully');
  };

  // Change role to owner
  const changeRole = async () => {
    try {
      const { data } = await axios.post(`${backendUrl}/api/owner/change-role`);
      if (data.success) {
        setUser(data.user);
        setIsOwner(true);
        toast.success(data.message);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to change role');
    }
  };

  // Fetch user & cars on mount if token exists
  useEffect(() => {
    if (token) {
      fetchUser();
    }
    fetchCars();
  }, [token]);

  const value = {
    backendUrl,
    user, setUser,
    token, setToken,
    isOwner, setIsOwner,
    cars, setCars,
    pickupDate, setPickupDate,
    returnDate, setReturnDate,
    showLogin, setShowLogin,
    fetchUser,
    fetchCars,
    login,
    registerUser,
    logout,
    changeRole,
  };

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
};

export default AppContext;
