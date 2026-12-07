// A lista de medicamentos do dia fica AQUI, num só lugar.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AppState } from 'react-native';
import { api } from '../services/api';

const MedicamentosContext = createContext(null);

// Este provider só existe enquanto alguém está logado 
export function MedicamentosProvider({ children }) {
  const [medicamentos, setMedicamentos] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null); // mensagem quando não deu para falar com o servidor
  const pedidoAtual = useRef(0); // ignora respostas antigas se vier outro pedido na frente
  const medicamentosRef = useRef(medicamentos); // a lista atual, para desfazer se o servidor recusar
  medicamentosRef.current = medicamentos;

  const recarregar = useCallback(async () => {
    const numero = ++pedidoAtual.current;
    setCarregando(true);
    setErro(null);

    const resposta = await api.listarMedicamentos();
    if (numero !== pedidoAtual.current) return;

    if (!resposta.ok) {
      setMedicamentos([]);
      setErro(resposta.erro);
    } else {
      setMedicamentos(resposta.medicamentos);
    }
    setCarregando(false);
  }, []);

  // Carrega ao entrar e de novo sempre que o app volta para a tela.
  useEffect(() => {
    recarregar();
    const assinatura = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') recarregar();
    });
    return () => assinatura.remove();
  }, [recarregar]);

  // Marca a dose como tomada ou pulad
  const registrar = useCallback(async (id, pulado) => {
    const trocar = (estado) =>
      setMedicamentos((atual) => atual.map((m) => (m.id === id ? { ...m, ...estado } : m)));

    const antes = medicamentosRef.current.find((m) => m.id === id);
    trocar({ tomado: !pulado, pulado });
    const resposta = await (pulado ? api.pularDose(id) : api.marcarTomado(id));
    if (!resposta.ok) {
      if (antes) trocar({ tomado: antes.tomado, pulado: antes.pulado });
      Alert.alert(pulado ? 'Não foi possível pular' : 'Não foi possível marcar', resposta.erro);
    }
    return resposta.ok;
  }, []);
  const marcarTomado = useCallback((id) => registrar(id, false), [registrar]);
  const pular = useCallback((id) => registrar(id, true), [registrar]);

  // Exclui o remédio inteiro (todos os horários). Some da tela na hora; se o servidor recusar, volta.
  const excluir = useCallback(async (medicamentoId) => {
    setMedicamentos((atual) => atual.filter((m) => m.medicamentoId !== medicamentoId));
    const resposta = await api.excluirMedicamento(medicamentoId);
    if (!resposta.ok) {
      recarregar();
      Alert.alert('Não foi possível excluir', resposta.erro);
    }
    return resposta.ok;
  }, [recarregar]);

  // "Desfazer": liga o remédio de novo e recarrega a lista
  const restaurar = useCallback(async (medicamentoId) => {
    const resposta = await api.restaurarMedicamento(medicamentoId);
    if (!resposta.ok) Alert.alert('Não foi possível desfazer', resposta.erro);
    recarregar();
  }, [recarregar]);

  const valor = useMemo(() => {
    const total = medicamentos.length;
    const tomados = medicamentos.filter((m) => m.tomado).length;
    const proximo = medicamentos.find((m) => !m.tomado && !m.pulado) ?? null;
    return { medicamentos, total, tomados, proximo, carregando, erro, recarregar, marcarTomado, pular, excluir, restaurar };
  }, [medicamentos, carregando, erro, recarregar, marcarTomado, pular, excluir, restaurar]);

  return <MedicamentosContext.Provider value={valor}>{children}</MedicamentosContext.Provider>;
}

// Igual ao useMedicamentos, mas devolve null fora do provider, em vez de dar erro.
export function useMedicamentosOpcional() {
  return useContext(MedicamentosContext);
}

export function useMedicamentos() {
  const contexto = useContext(MedicamentosContext);
  if (!contexto) throw new Error('useMedicamentos precisa estar dentro do MedicamentosProvider.');
  return contexto;
}