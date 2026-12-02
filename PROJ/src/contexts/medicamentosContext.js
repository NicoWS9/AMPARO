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

  // Marca a dose como tomada: a tela muda na hora e o servidor é avisado em seguida.
  // Se o servidor recusar, desfaz e avisa a pessoa.
  const marcarTomado = useCallback(async (id) => {
    const trocar = (tomado) =>
      setMedicamentos((atual) => atual.map((m) => (m.id === id ? { ...m, tomado } : m)));

    trocar(true);
    const resposta = await api.marcarTomado(id);
    if (!resposta.ok) {
      trocar(false);
      Alert.alert('Não foi possível marcar', resposta.erro);
    }
  }, []);

  const valor = useMemo(() => {
    const total = medicamentos.length;
    const tomados = medicamentos.filter((m) => m.tomado).length;
    const proximo = medicamentos.find((m) => !m.tomado) ?? null;
    return { medicamentos, total, tomados, proximo, carregando, erro, recarregar, marcarTomado };
  }, [medicamentos, carregando, erro, recarregar, marcarTomado]);

  return <MedicamentosContext.Provider value={valor}>{children}</MedicamentosContext.Provider>;
}

export function useMedicamentos() {
  const contexto = useContext(MedicamentosContext);
  if (!contexto) throw new Error('useMedicamentos precisa estar dentro do MedicamentosProvider.');
  return contexto;
}