import { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Navbar from './components/Navbar';
import ModalPlanejamento from './components/ModalPlanejamento';
import Planejamento from './pages/Planejamento';
import Calendario from './pages/Calendario';
import Relatorios from './pages/Relatorios';
import Kits from './pages/Kits';

function RotaPrivada({ children, onNovoPlanejamento }) {
  const token = localStorage.getItem('central_mkt_token');
  if (!token) return <Navigate to="/login" replace />;
  return (
    <>
      <Navbar onNovoPlanejamento={onNovoPlanejamento} />
      <main className="container">{children}</main>
    </>
  );
}

export default function App() {
  const [modalAberto, setModalAberto] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const abrirModal = () => setModalAberto(true);
  const recarregarDados = () => setRefreshKey((prev) => prev + 1);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/"
          element={
            <RotaPrivada onNovoPlanejamento={abrirModal}>
              <Dashboard onNovoPlanejamento={abrirModal} refreshKey={refreshKey} />
            </RotaPrivada>
          }
        />
        <Route
          path="/calendario"
          element={
            <RotaPrivada onNovoPlanejamento="{abrirModal}">
              <Calendario onNovoPlanejamento="{abrirModal}" refreshKey="{refreshKey}" />
            </RotaPrivada>
          }
        />
        <Route
          path="/planejamento"
          element={
            <RotaPrivada onNovoPlanejamento="{abrirModal}">
              <Planejamento onNovoPlanejamento="{abrirModal}" refreshKey="{refreshKey}" />
            </RotaPrivada>
          }
        />
        <Route
          path="/relatorios"
          element={
            <RotaPrivada onNovoPlanejamento="{abrirModal}">
              <Relatorios refreshKey="{refreshKey}" />
            </RotaPrivada>
          }
        />
        <Route
          path="/kits"
          element={
            <RotaPrivada onNovoPlanejamento={abrirModal}>
              <Kits />
            </RotaPrivada>
          }
        />
      </Routes>

      <ModalPlanejamento
        aberto={modalAberto}
        onFechar={() => setModalAberto(false)}
        onSucesso={recarregarDados}
      />
    </BrowserRouter>
  );
}