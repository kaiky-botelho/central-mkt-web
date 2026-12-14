import { useState } from 'react';
import api from '../services/api';
import './ModalPlanejamento.css';

export default function ModalPublicar({ publicacao, onFechar, onSucesso }) {
    const agora = new Date();
    const dataPadrao = agora.toISOString().split('T')[0];
    const horaPadrao = agora.toTimeString().slice(0, 5);

    const [dataReal, setDataReal] = useState(dataPadrao);
    const [horaReal, setHoraReal] = useState(horaPadrao);
    const [linkPublicacao, setLinkPublicacao] = useState('');
    const [urlImagem, setUrlImagem] = useState('');
    const [erro, setErro] = useState('');
    const [salvando, setSalvando] = useState(false);

    if (!publicacao) return null;

    async function handleSubmit(e) {
        e.preventDefault();
        setErro('');
        setSalvando(true);

        try {
            const dataPublicacao = new Date(`${dataReal}T${horaReal || '12:00'}:00`).toISOString();

            await api.patch(`/publicacoes/${publicacao.id}/publicar`, {
                dataPublicacao,
                linkPublicacao: linkPublicacao.trim() || null,
                urlImagem: urlImagem.trim() || null
            });

            onSucesso();
            onFechar();
        } catch (err) {
            setErro(err.response?.data?.erro || 'Erro ao registrar publicação.');
        } finally {
            setSalvando(false);
        }
    }

    return (
        <div className="modal-overlay" onClick={onFechar}>
            <div className="modal-box" onClick={(e) => e.stopPropagation()}>
                <button className="modal-close" onClick={onFechar} type="button">
                    ×
                </button>

                <span className="eyebrow">Confirmar Entrega</span>
                <h2 className="modal-title">Marcar como Postada</h2>

                <p style={{ fontFamily: 'var(--font-serif)', fontSize: '20px', marginBottom: '20px' }}>
                    {publicacao.titulo}
                </p>

                <form onSubmit={handleSubmit}>
                    <div className="modal-row">
                        <div className="modal-field">
                            <label className="modal-label">Data da publicação</label>
                            <input
                                type="date"
                                className="modal-input"
                                value={dataReal}
                                onChange={(e) => setDataReal(e.target.value)}
                                required
                            />
                        </div>

                        <div className="modal-field">
                            <label className="modal-label">Horário real</label>
                            <input
                                type="time"
                                className="modal-input"
                                value={horaReal}
                                onChange={(e) => setHoraReal(e.target.value)}
                                required
                            />
                        </div>
                    </div>

                    <div className="modal-field">
                        <label className="modal-label">Link da publicação</label>
                        <input
                            type="url"
                            className="modal-input"
                            placeholder="https://instagram.com/p/..."
                            value={linkPublicacao}
                            onChange={(e) => setLinkPublicacao(e.target.value)}
                        />
                    </div>

                    <div className="modal-field">
                        <label className="modal-label">URL da imagem / arte</label>
                        <input
                            type="url"
                            className="modal-input"
                            placeholder="https://..."
                            value={urlImagem}
                            onChange={(e) => setUrlImagem(e.target.value)}
                        />
                    </div>

                    {erro && <p className="modal-error">{erro}</p>}

                    <div className="modal-actions">
                        <button type="submit" className="btn-primary" disabled={salvando}>
                            {salvando ? 'Registrando...' : 'Confirmar Publicação'}
                        </button>
                        <button type="button" className="btn-outline" onClick={onFechar}>
                            Cancelar
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}