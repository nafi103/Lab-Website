import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from '../Navbar/Navbar';
import Footer from '../Footer/Footer';

const PublicLayout = () => {
  const location = useLocation();
  const isHome = location.pathname === '/';

  return (
    <div className="App public-layout">
      <Navbar />
      {isHome ? (
        <Outlet />
      ) : (
        <main className="main-content">
          <div className="container">
            <Outlet />
          </div>
        </main>
      )}
      <Footer />
    </div>
  );
};

export default PublicLayout;
