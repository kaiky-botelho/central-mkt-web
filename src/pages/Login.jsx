import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import './Login.css';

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
            {/* Logo discreta no topo esquerdo */}
            <header className="login-brand">
                <span className="brand-dot" />
                <span className="brand-name">central.mkt</span>
            </header>

            <main className="login-layout">
                {/* Coluna esquerda: Formulário clean */}
                <section className="login-form-section">
                    <div className="login-box">
                        <span className="eyebrow">Central do Marketing</span>
                        <h1 className="login-title">Entrar no painel</h1>

                        <form onSubmit={handleSubmit} className="login-form">
                            <div className="form-group">
                                <label htmlFor="email" className="form-label">
                                    E-mail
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
                                    Senha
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
                                {carregando ? 'Entrando...' : 'Entrar no Painel'}
                            </button>
                        </form>
                    </div>
                </section>

                {/* Coluna direita: Painel ilustrado estilo editorial */}
                <aside className="login-visual-section" aria-hidden="true">
                    <div className="visual-card">
                        {/* Recortes decorativos topo/base inspirados no card da ref */}
                        <span className="visual-notch visual-notch-top" />
                        <span className="visual-notch visual-notch-bottom" />

                        <div className="visual-inner-frame">
                            {/* Ilustração vetorial leve (pode trocar por um <img> depois) */}
                            <svg
                                className="visual-svg"
                                viewBox="0 0 420 460"
                                fill="none"
                                xmlns="http://www.w3.org/2000/svg"
                            >
                                {/* Fundo rosa suave interno */}
                                <rect x="46" y="42" width="328" height="376" rx="18" fill="#FF8EC7" />

                                {/* Brilhos / estrelas */}
                                <path d="M90 88L95 74L100 88L114 93L100 98L95 112L90 98L76 93L90 88Z" fill="#FFFFFF" />
                                <path d="M332 340L335 330L338 340L348 343L338 346L335 356L332 346L322 343L332 340Z" fill="#FFFFFF" />

                                {/* Card flutuante de campanha */}
                                <rect x="86" y="135" width="248" height="160" rx="20" fill="#FFFFFF" stroke="#18181B" strokeWidth="3.5" />
                                <circle cx="112" cy="161" r="6" fill="#008A4B" />
                                <circle cx="132" cy="161" r="6" fill="#FFB800" />
                                <circle cx="152" cy="161" r="6" fill="#FF5A5F" />

                                {/* Gráfico estilizado dentro do card */}
                                <rect x="112" y="232" width="28" height="40" rx="8" fill="#18181B" />
                                <rect x="154" y="206" width="28" height="66" rx="8" fill="#FFB800" stroke="#18181B" strokeWidth="3" />
                                <rect x="196" y="218" width="28" height="54" rx="8" fill="#18181B" />
                                <rect x="238" y="182" width="28" height="90" rx="8" fill="#008A4B" stroke="#18181B" strokeWidth="3" />
                                <rect x="280" y="196" width="28" height="76" rx="8" fill="#FF8EC7" stroke="#18181B" strokeWidth="3" />

                                {/* Balão / megafone editorial */}
                                <rect x="220" y="76" width="128" height="52" rx="26" fill="#FFB800" stroke="#18181B" strokeWidth="3.5" />
                                <text
                                    x="284"
                                    y="108"
                                    textAnchor="middle"
                                    fill="#18181B"
                                    fontSize="16"
                                    fontWeight="800"
                                    fontFamily="sans-serif"
                                >
                                    +142% ROI
                                </text>

                                {/* Pill inferior */}
                                <rect x="74" y="328" width="174" height="46" rx="23" fill="#FFFFFF" stroke="#18181B" strokeWidth="3.5" />
                                <circle cx="100" cy="351" r="10" fill="#008A4B" />
                                <rect x="120" y="345" width="106" height="12" rx="6" fill="#18181B" />
                            </svg>

                            <p className="visual-caption">
                                Campanhas, métricas e rotina criativa num só lugar.
                            </p>
                        </div>
                    </div>
                </aside>
            </main>
        </div>
    );
}
