import { NavLink, useNavigate } from 'react-router-dom';
import './Navbar.css';

export default function Navbar({ onNovoPlanejamento }) {
    const navigate = useNavigate();

    const hoje = new Date().toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    }).replace('.', '');

    function handleSair() {
        localStorage.removeItem('central_mkt_token');
        localStorage.removeItem('central_mkt_usuario');
        navigate('/login');
    }

    return (
        <header className="navbar">
            <div className="navbar-inner">
                <div className="navbar-left">
                    <NavLink to="/" className="navbar-logo">CENTRAL.MKT</NavLink>

                    <nav className="navbar-links">
                        <NavLink to="/" end className="navbar-link">Central</NavLink>
                        <NavLink to="/calendario" className="navbar-link">Calendário</NavLink>
                        <NavLink to="/planejamento" className="navbar-link">Planejamento</NavLink>
                        <NavLink to="/relatorios" className="navbar-link">Relatórios</NavLink>
                        <NavLink to="/kits" className="navbar-link">Kits Onboarding</NavLink>
                    </nav>
                </div>

                <div className="navbar-right">
                    <span className="navbar-date">{hoje}</span>
                    {onNovoPlanejamento && (
                        <button className="btn-outline" onClick={onNovoPlanejamento}>
                            + Novo Planejamento
                        </button>
                    )}
                    <button className="btn-outline" onClick={handleSair}>
                        Sair
                    </button>
                </div>
            </div>
        </header>
    );
}