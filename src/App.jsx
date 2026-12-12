import { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Navbar from './components/Navbar';
import ModalPlanejamento from './components/ModalPlanejamento';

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
          element={<RotaPrivada onNovoPlanejamento={abrirModal}><h1>Calendário (Etapa 3)</h1></RotaPrivada>}
        />
        <Route
          path="/planejamento"
          element={<RotaPrivada onNovoPlanejamento={abrirModal}><h1>Planejamento (Etapa 3)</h1></RotaPrivada>}
        />
        <Route
          path="/relatorios"
          element={<RotaPrivada onNovoPlanejamento={abrirModal}><h1>Relatórios (Etapa 4)</h1></RotaPrivada>}
        />
        <Route
          path="/kits"
          element={<RotaPrivada onNovoPlanejamento={abrirModal}><h1>Kits Onboarding (Etapa 5)</h1></RotaPrivada>}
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