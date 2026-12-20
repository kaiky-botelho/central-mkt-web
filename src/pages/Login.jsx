import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import './Login.css';

const VETOR_ESQUERDA = 'https://i.pinimg.com/736x/6f/80/e2/6f80e21ac862b3facda5bdc62649695e.jpg';
const VETOR_DIREITA = 'https://i.pinimg.com/736x/07/f7/ba/07f7ba602f2fe7a8755526b2a642cec9.jpg';
// Opção extra caso queira trocar algum dos lados:
// const VETOR_EXTRA = 'https://i.pinimg.com/1200x/12/b9/6f/12b96faafbacf7407a880e98bc09658a.jpg';

export default function Login() {
    const [email, setEmail] = useState('');
    const [senha, setSenha] = useState('');
    const [mostrarSenha, setMostrarSenha] = useState(false);
    const [erro, setErro] = useState('');
    const [carregando, setCarregando] = useState(false);
    const navigate = useNavigate();

    async function handleSubmit(e) {
        e.preventDefault();
        setErro('');
        setCarregando(true);

        try {
            const { data } = await api.post('/auth/login', { email, senha });

            if (!data?.token) {
                setErro('O servidor não retornou um token de acesso. Tente novamente.');
                return;
            }

            localStorage.setItem('central_mkt_token', data.token);
            if (data.usuario) {
                localStorage.setItem('central_mkt_usuario', JSON.stringify(data.usuario));
            }
            navigate('/', { replace: true });
        } catch (err) {
            setErro(err.response?.data?.erro || 'E-mail ou senha inválidos.');
        } finally {
            setCarregando(false);
        }
    }

    return (
        <div className="login-page">
            {/* TOPO */}
            <header className="login-header">
                <div className="login-brand-block">
                    <span className="login-brand">CENTRAL.MKT</span>
                    <div className="login-brand-divider" />
                    <span className="login-brand-sub">Gestão Editorial →</span>
                </div>

                <div className="login-header-right">
                    <span className="login-header-tag">Marketing &amp; Comunicação</span>
                </div>
            </header>

            {/* CONTEÚDO CENTRAL + VETORES */}
            <main className="login-main">
                {/* Ilustração esquerda */}
                <img
                    src={VETOR_ESQUERDA}
                    alt=""
                    aria-hidden="true"
                    className="login-vector login-vector-left"
                />

                {/* Detalhes geométricos sutis (como na referência) */}
                <div className="login-accent-block login-accent-left" aria-hidden="true" />
                <div className="login-accent-block login-accent-right" aria-hidden="true" />

                {/* Card de Login */}
                <section className="login-card">
                    <h1 className="login-title">Acesso à Central</h1>
                    <p className="login-subtitle">
                        Informe seus dados para entrar no calendário editorial da equipe
                    </p>

                    <form onSubmit={handleSubmit} className="login-form">
                        <div className="login-input-wrap">
                            <input
                                type="email"
                                className="login-input"
                                placeholder="Seu e-mail corporativo"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                            />
                        </div>

                        <div className="login-input-wrap">
                            <input
                                type={mostrarSenha ? 'text' : 'password'}
                                className="login-input login-input-pass"
                                placeholder="Senha"
                                value={senha}
                                onChange={(e) => setSenha(e.target.value)}
                                required
                            />
                            <button
                                type="button"
                                className="login-toggle-pass"
                                onClick={() => setMostrarSenha((v) => !v)}
                            >
                                {mostrarSenha ? 'Ocultar' : 'Mostrar'}
                            </button>
                        </div>

                        {erro && <p className="login-error">{erro}</p>}

                        <button
                            type="submit"
                            className="login-submit"
                            disabled={carregando}
                        >
                            {carregando ? 'Entrando...' : 'Entrar'}
                        </button>
                    </form>
                </section>

                {/* Ilustração direita */}
                <img
                    src={VETOR_DIREITA}
                    alt=""
                    aria-hidden="true"
                    className="login-vector login-vector-right"
                />
            </main>

            {/* RODAPÉ */}
            <footer className="login-footer">
                <span>CENTRAL.MKT © 2026</span>
                <span className="login-footer-sep">|</span>
                <span>Calendário Editorial</span>
            </footer>
        </div>
    );
}