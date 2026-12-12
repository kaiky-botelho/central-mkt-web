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
            <div className="login-card">
                <span className="eyebrow">Central do Marketing</span>
                <h1 className="login-title">CENTRAL.MKT</h1>

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label className="form-label">E-mail</label>
                        <input
                            type="email"
                            className="form-input"
                            placeholder="seu@email.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label">Senha</label>
                        <input
                            type="password"
                            className="form-input"
                            placeholder="••••••••"
                            value={senha}
                            onChange={(e) => setSenha(e.target.value)}
                            required
                        />
                    </div>

                    {erro && <p className="login-error">{erro}</p>}

                    <button type="submit" className="btn-primary login-btn" disabled={carregando}>
                        {carregando ? 'Entrando...' : 'Entrar no Painel'}
                    </button>
                </form>
            </div>
        </div>
    );
}