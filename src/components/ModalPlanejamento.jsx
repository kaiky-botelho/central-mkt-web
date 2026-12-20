import { useEffect, useState } from 'react';
import api from '../services/api';
import './ModalPlanejamento.css';

export default function ModalPlanejamento({
    aberto,
    onFechar,
    onSucesso,
    publicacaoParaEditar = null
}) {
    const [titulo, setTitulo] = useState('');
    const [canal, setCanal] = useState('Instagram');
    const [formato, setFormato] = useState('');
    const [data, setData] = useState('');
    const [horario, setHorario] = useState('09:00');
    const [legenda, setLegenda] = useState('');
    const [erro, setErro] = useState('');
    const [salvando, setSalvando] = useState(false);

    useEffect(() => {
        if (!aberto) return;

        if (publicacaoParaEditar) {
            const d = new Date(publicacaoParaEditar.dataPlanejada);
            const ano = d.getFullYear();
            const mes = String(d.getMonth() + 1).padStart(2, '0');
            const dia = String(d.getDate()).padStart(2, '0');
            const hh = String(d.getHours()).padStart(2, '0');
            const mm = String(d.getMinutes()).padStart(2, '0');

            setTitulo(publicacaoParaEditar.titulo || '');
            setCanal(publicacaoParaEditar.canal || 'Instagram');
            setFormato(publicacaoParaEditar.formato || '');
            setData(`${ano}-${mes}-${dia}`);
            setHorario(`${hh}:${mm}`);
            setLegenda(publicacaoParaEditar.legenda || '');
        } else {
            setTitulo('');
            setCanal('Instagram');
            setFormato('');
            setData('');
            setHorario('09:00');
            setLegenda('');
        }
        setErro('');
    }, [aberto, publicacaoParaEditar]);

    if (!aberto) return null;

    async function handleSubmit(e) {
        e.preventDefault();
        setErro('');
        setSalvando(true);

        try {
            const usuarioSalvo = JSON.parse(localStorage.getItem('central_mkt_usuario') || '{}');
            const dataPlanejada = new Date(`${data}T${horario || '09:00'}:00`).toISOString();

            const payload = {
                titulo,
                canal,
                formato,
                dataPlanejada,
                legenda,
                autorId: usuarioSalvo.id
            };

            if (publicacaoParaEditar?.id) {
                await api.put(`/publicacoes/${publicacaoParaEditar.id}`, payload);
            } else {
                await api.post('/publicacoes', payload);
            }

            onSucesso();
            onFechar();
        } catch (err) {
            setErro(err.response?.data?.erro || 'Erro ao salvar planejamento.');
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

                <span className="eyebrow">Mesa de Produção</span>
                <h2 className="modal-title">
                    {publicacaoParaEditar ? 'Editar Planejamento' : 'Novo Planejamento'}
                </h2>

                <form onSubmit={handleSubmit}>
                    <div className="modal-field">
                        <label className="modal-label">Título</label>
                        <input
                            type="text"
                            className="modal-input"
                            placeholder="Nome do conteúdo"
                            value={titulo}
                            onChange={(e) => setTitulo(e.target.value)}
                            required
                        />
                    </div>

                    <div className="modal-row">
                        <div className="modal-field">
                            <label className="modal-label">Canal / Rede</label>
                            <select
                                className="modal-select"
                                value={canal}
                                onChange={(e) => setCanal(e.target.value)}
                            >
                                <option value="Instagram">Instagram</option>
                                <option value="LinkedIn">LinkedIn</option>
                                <option value="TikTok">TikTok</option>
                                <option value="Portal">Portal</option>
                                <option value="E-mail">E-mail</option>
                                <option value="YouTube">YouTube</option>
                            </select>
                        </div>

                        <div className="modal-field">
                            <label className="modal-label">Formato</label>
                            <input
                                type="text"
                                className="modal-input"
                                placeholder="Carrossel, Reels, Artigo..."
                                value={formato}
                                onChange={(e) => setFormato(e.target.value)}
                                required
                            />
                        </div>
                    </div>

                    <div className="modal-row">
                        <div className="modal-field">
                            <label className="modal-label">Data</label>
                            <input
                                type="date"
                                className="modal-input"
                                value={data}
                                onChange={(e) => setData(e.target.value)}
                                required
                            />
                        </div>

                        <div className="modal-field">
                            <label className="modal-label">Horário</label>
                            <input
                                type="time"
                                className="modal-input"
                                value={horario}
                                onChange={(e) => setHorario(e.target.value)}
                                required
                            />
                        </div>
                    </div>

                    <div className="modal-field">
                        <label className="modal-label">Legenda / Observações</label>
                        <textarea
                            className="modal-textarea"
                            placeholder="Resumo editorial do conteúdo"
                            value={legenda}
                            onChange={(e) => setLegenda(e.target.value)}
                        />
                    </div>

                    {erro && <p className="modal-error">{erro}</p>}

                    <div className="modal-actions">
                        <button type="submit" className="btn-primary" disabled={salvando}>
                            {salvando
                                ? 'Salvando...'
                                : publicacaoParaEditar
                                    ? 'Salvar Alterações'
                                    : 'Salvar Pauta'}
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