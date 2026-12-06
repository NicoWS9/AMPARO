// A lista de medicamentos do dia fica AQUI, num só lugar.
// A tela Início e a tela Medicamentos leem desta mesma lista, então quando
// você marca "tomado" em uma, a outra já aparece atualizada.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AppState } from 'react-native';

import { api } from '../services/api';

const MedicamentosContext = createContext(null);

// Este provider só existe enquanto alguém está logado (fica dentro do AppLogado, no App.js):
// ao sair, ele some junto com a lista, então não precisa limpar nada.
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

  // Carrega ao entrar e de novo sempre que o app volta para a tela:
  // o celular deixa o app aberto de um dia para o outro, e a lista de ontem não pode aparecer hoje.
  useEffect(() => {
    recarregar();
    const assinatura = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') recarregar();
    });
    return () => assinatura.remove();
  }, [recarregar]);

  // Marca a dose como tomada ou pulada: a tela muda na hora e o servidor é avisado em seguida.
  // Se o servidor recusar, desfaz e avisa a pessoa.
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
  // Devolve true se deu certo (a tela então oferece o "Desfazer").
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
// Usado pela tela de cadastro de remédio, que também abre no app do FAMILIAR (que não tem essa lista).
export function useMedicamentosOpcional() {
  return useContext(MedicamentosContext);
}

export function useMedicamentos() {
  const contexto = useContext(MedicamentosContext);
  if (!contexto) throw new Error('useMedicamentos precisa estar dentro do MedicamentosProvider.');
  return contexto;
}