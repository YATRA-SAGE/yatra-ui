import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from './modules/user/contexts/ThemeContext';
import { BusDataProvider } from './contexts/BusDataProvider';
import { SocketProvider } from './contexts/SocketContext';
import UserRoutes from './modules/user/routes';
import DriverRoutes from './modules/driver/routes';
import AdminRoutes from './modules/admin/routes';
import { Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import './index.css';

function App() {
  return (
    <SocketProvider>
      <BusDataProvider>
        <ThemeProvider>
          <Toaster position="top-right" reverseOrder={false} />
          <BrowserRouter>
            <Routes>
              {/* Driver Module Routes */}
              <Route path="/driver/*" element={<DriverRoutes />} />

              {/* Admin Module Routes */}
              <Route path="/admin/*" element={<AdminRoutes />} />

              {/* User Module Routes */}
              <Route path="/*" element={<UserRoutes />} />
            </Routes>
          </BrowserRouter>
        </ThemeProvider>
      </BusDataProvider>
    </SocketProvider>
  );
}

export default App;
