import { createContext, useContext } from 'react';

export const BankSampahContext = createContext(null);

export function useBankSampah() {
  const context = useContext(BankSampahContext);
  if (!context) {
    throw new Error('useBankSampah harus digunakan di dalam BankSampahProvider');
  }
  return context;
}
