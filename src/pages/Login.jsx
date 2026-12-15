import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import './Login.css';

const LOGIN_IMAGE_URL =
    'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80';

export default function Login() {
    const [email, setEmail] = useState('');
    const [senha, setSenha] = useState('');
    const [erro, setErro] = useState('');
    const [carregando, setCarregando] = useState(false);
    const navigate = useNavigate();

    async function handleSubmit(e) {
        e.preventDefault();
        setErro('');
        setCarregando(true);

        try {
            const { data } = await api.post('/auth/login', { email, senha });
            localStorage.setItem('central_mkt_token', data.token);
            if (data.usuario) {
                localStorage.setItem('central_mkt_usuario', JSON.stringify(data.usuario));
            }
            navigate('/');
        } catch (err) {
            setErro(err.response?.data?.erro || 'Credenciais inválidas.');
        } finally {
            setCarregando(false);
        }
    }

    return (
        <div className="login-page">
            <header className="login-brand">
                <span className="brand-name">CENTRAL.MKT</span>
            </header>

            <main className="login-layout">
                {/* Coluna esquerda: Formulário */}
                <section className="login-form-section">
                    <div className="login-box">
                        <span className="eyebrow">CENTRAL DO MARKETING</span>
                        <h1 className="login-title">ACESSE O PAINEL</h1>
                        <p className="login-subtitle">
                            Entre com suas credenciais para gerenciar conteúdos, calendário e kits.
                        </p>

                        <form onSubmit={handleSubmit} className="login-form">
                            <div className="form-group">
                                <label htmlFor="email" className="form-label">
                                    E-MAIL
                                </label>
                                <input
                                    id="email"
                                    type="email"
                                    className="form-input"
                                    placeholder="seu@email.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label htmlFor="senha" className="form-label">
                                    SENHA
                                </label>
                                <input
                                    id="senha"
                                    type="password"
                                    className="form-input"
                                    placeholder="••••••••"
                                    value={senha}
                                    onChange={(e) => setSenha(e.target.value)}
                                    required
                                />
                            </div>

                            {erro && <p className="login-error">{erro}</p>}

                            <button
                                type="submit"
                                className="login-btn"
                                disabled={carregando}
                            >
                                {carregando ? 'ENTRANDO...' : 'ENTRAR NO PAINEL →'}
                            </button>
                        </form>
                    </div>
                </section>

                {/* Coluna direita: Card editorial com foto */}
                <aside className="login-visual-section" aria-hidden="true">
                    <div className="visual-card">
                        <span className="visual-notch visual-notch-top" />
                        <span className="visual-notch visual-notch-bottom" />

                        <div className="visual-photo-wrapper">
                            <img
                                src={LOGIN_IMAGE_URL}
                                alt=""
                                className="visual-photo"
                            />
                            <div className="visual-overlay" />

                            <div className="visual-footer-badge">
                                <span className="visual-badge-tag">SISTEMA INTERNO</span>
                                <p className="visual-badge-text">
                                    Planejamento, ritmo semanal e execução em um só lugar.
                                </p>
                            </div>
                        </div>
                    </div>
                </aside>
            </main>
        </div>
    );
}
