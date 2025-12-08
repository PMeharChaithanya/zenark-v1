import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiService } from '../services/apiService';

interface User {
  id: string;
  name: string;
  email: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUserName: (newName: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);

  useEffect(() => {
    checkAuthStatus();
  }, []);



  const checkAuthStatus = async () => {
    try {
      console.log('🔵 [AuthContext] Starting checkAuthStatus');

      // Check if token exists in storage
      const token = await AsyncStorage.getItem('authToken');
      console.log('🔵 [AuthContext] Token exists:', !!token);

      // If no token, user is not logged in
      if (!token) {
        console.log('🔵 [AuthContext] No token found, setting not authenticated');
        setUser(null);
        setIsAuthenticated(false);
        setIsLoading(false);
        return;
      }

      // Token exists, get email and name from storage
      const storedEmail = await AsyncStorage.getItem('userEmail');
      const storedName = await AsyncStorage.getItem('displayName');

      console.log('🔵 [AuthContext] Found token. Email:', storedEmail, 'Name:', storedName);

      if (storedEmail) {
        // Use stored name if available, otherwise default to 'User'
        const name = storedName || 'User';

        console.log('🟢 [AuthContext] Restoring user. Name:', name);
        setUser({ id: storedEmail, name: name, email: storedEmail });
        setIsAuthenticated(true);
      } else {
        // Token exists but no email - treat as logged in anyway
        console.log('🟡 [AuthContext] Token exists but no email, still authenticated');
        setIsAuthenticated(true);
      }

      setIsLoading(false);

      // Note: Skipping background token validation to reduce unnecessary API calls
      // Token validation will happen when user tries to use it (on first API request)
      // This reduces startup time and API load
    } catch (error) {
      console.error('🔴 [AuthContext] Error checking auth status:', error);
      setIsAuthenticated(false);
      setUser(null);
      setIsLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    const normalizedEmail = email.trim().toLowerCase();

    try {
      const response = await apiService.signin(normalizedEmail, password);

      // Validate response has token
      if (!response?.token) {
        throw new Error('No token in response');
      }

      // Use id from response (backend now provides it directly)
      const id = response.id || normalizedEmail;

      // Try to get name from response, otherwise derive
      // Check response.user.name, response.name, or derive
      const apiName = response.user?.name || (response as any).name;
      // Use name from API or default to 'User' (backend doesn't send name on signin sometimes)
      const nameToUse = apiName || 'User';

      console.log('🔵 [AuthContext] Login success. Name from API:', apiName, 'Using:', nameToUse);

      // Store auth data for persistence
      try {
        await AsyncStorage.setItem('userEmail', normalizedEmail);
        await AsyncStorage.setItem('displayName', nameToUse);
      } catch (error) {
        console.error('Error storing auth data:', error);
      }

      const finalUser = { id, name: nameToUse, email: normalizedEmail };

      setUser(finalUser);
      setIsAuthenticated(true);
    } catch (error: any) {
      console.error('🔴 Login failed:', error?.message);
      setIsAuthenticated(false);
      setUser(null);
      throw error;
    }
  };

  const signup = async (name: string, email: string, password: string) => {
    const normalizedEmail = email.trim().toLowerCase();
    const displayName = name.trim();

    try {
      // Perform signup
      const response = await apiService.signup(displayName, normalizedEmail, password);

      if (!response?.token) {
        // Try to sign in instead
        console.log('🔵 Signup did not return token, attempting signin');
        const signinResponse = await apiService.signin(normalizedEmail, password);

        const id = signinResponse.id || normalizedEmail;

        // Store email
        try {
          await AsyncStorage.setItem('userEmail', normalizedEmail);
        } catch (storageError) {
          console.error('Error storing user data:', storageError);
        }

        const finalUser = { id, name: displayName, email: normalizedEmail };
        setUser(finalUser);
        setIsAuthenticated(true);
        return;
      }

      const id = response.id || normalizedEmail;

      // Store auth data
      try {
        await AsyncStorage.setItem('userEmail', normalizedEmail);
        await AsyncStorage.setItem('displayName', displayName);
      } catch (storageError) {
        console.error('Error storing user data:', storageError);
      }

      const finalUser = { id, name: displayName, email: normalizedEmail };
      setUser(finalUser);
      setIsAuthenticated(true);
    } catch (error: any) {
      console.error('🔴 Signup failed:', error?.message);
      setIsAuthenticated(false);
      setUser(null);
      throw error;
    }
  };

  const logout = async () => {
    await apiService.signout();
    try {
      // Clear ALL user-related data on logout
      await AsyncStorage.removeItem('userEmail');
      await AsyncStorage.removeItem('displayName');
      await AsyncStorage.removeItem('authToken');
      await AsyncStorage.removeItem('sessionId');
      await AsyncStorage.removeItem('chatHistory');
      await AsyncStorage.removeItem('questionIndex');
    } catch { }
    setUser(null);
    setIsAuthenticated(false);
  };

  const updateUserName = async (newName: string) => {
    console.log('🔵 [AuthContext.updateUserName] Updating user name:', newName);

    if (!user) {
      console.error('🔴 [AuthContext.updateUserName] No user found');
      throw new Error('No user logged in');
    }

    try {
      // Call API to change name - now returns the updated name
      const response = await apiService.changeName(newName);
      console.log('🟢 [AuthContext.updateUserName] Changed name via API, response:', response);

      // Extract name from response (backend now returns it)
      const updatedName = response?.name || newName;

      // Store the updated name in localStorage
      try {
        await AsyncStorage.setItem('displayName', updatedName);
      } catch (storageError) {
        console.error('Error storing updated name:', storageError);
      }

      // Update in state with name from response
      const updatedUser = { ...user, name: updatedName };
      setUser(updatedUser);

      console.log('🟢 [AuthContext.updateUserName] Updated user state:', updatedUser);
    } catch (error) {
      console.error('🔴 [AuthContext.updateUserName] Error updating name:', error);
      throw error;
    }
  };

  const value: AuthContextType = {
    user,
    isAuthenticated,
    isLoading,
    login,
    signup,
    logout,
    updateUserName,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
