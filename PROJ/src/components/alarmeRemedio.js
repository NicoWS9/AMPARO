// Tela cheia "Hora do remédio" + tudo o que liga os alarmes do celular ao app:
//  - agenda os alarmes dos próximos dias sempre que a lista de remédios muda;
//  - quando a pessoa toca no aviso, abre esta tela;
//  - quando toca num botão do aviso (Tomei / Adiar / Pular), já registra sem abrir a tela;
//  - com o app aberto na hora do remédio, a tela aparece sozinha.
// Tomei e Pular vão para o servidor, então aparecem no Início, em Medicamentos e na Agenda.
import { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, Modal, StatusBar } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';

import AneisDecorativos from './aneisDecorativos';
import { useMedicamentos } from '../contexts/medicamentosContext';
import { api } from '../services/api';
import { prepararAlarmes, proximasDoses, agendarAlarmes, adiarAlarme, ADIAR_MINUTOS } from '../services/alarmes';
import { estilosAlarme as estilos } from '../styles/alarmeStyles';
import { isoDoDia } from '../utils/formularios';

export default function AlarmeRemedio() {
  const insets = useSafeAreaInsets();
  const { medicamentos, marcarTomado, pular, recarregar } = useMedicamentos();
  const [permitido, setPermitido] = useState(false);
  const [fila, setFila] = useState([]); // doses esperando resposta (dois remédios no mesmo horário = 2 telas)
  const respondidas = useRef(new Set()); // o mesmo toque pode chegar duas vezes ao abrir o app
  const agendando = useRef(Promise.resolve()); // um agendamento por vez, sem misturar

  useEffect(() => {
    prepararAlarmes().then(setPermitido).catch(() => {});
  }, []);

  // Reagenda sempre que a lista muda (abrir o app, cadastrar, excluir, tomar, pular)
  useEffect(() => {
    if (!permitido) return;
    const registradasHoje = new Set(medicamentos.filter((m) => m.tomado || m.pulado).map((m) => m.id));
    agendando.current = agendando.current
      .then(async () => {
        const resposta = await api.buscarAgenda(isoDoDia(new Date()));
        if (resposta.ok) {
          await agendarAlarmes(proximasDoses(resposta.medicamentos, registradasHoje), registradasHoje);
        }
      })
      .catch(() => {}); // sem internet: ficam os alarmes que já estavam agendados
  }, [permitido, medicamentos]);

  const mostrar = (dose) =>
    setFila((atual) => (atual.some((d) => d.horarioId === dose.horarioId) ? atual : [...atual, dose]));
  const tirar = (dose) => setFila((atual) => atual.filter((d) => d.horarioId !== dose.horarioId));

  // O que fazer com cada escolha (vale para a tela e para os botões do aviso)
  const escolher = useCallback(
    async (acao, dose) => {
      tirar(dose);
      if (acao === 'adiar') await adiarAlarme(dose);
      else if (await (acao === 'tomei' ? marcarTomado : pular)(dose.horarioId)) recarregar();
    },
    [marcarTomado, pular, recarregar]
  );

  // A pessoa mexeu no aviso (com o app aberto, em segundo plano ou fechado)
  const responder = useCallback(
    (resposta) => {
      const { identifier, content } = resposta.notification.request;
      const chave = `${identifier}:${resposta.actionIdentifier}`;
      if (!content.data?.horarioId || respondidas.current.has(chave)) return;
      respondidas.current.add(chave);
      Notifications.dismissNotificationAsync(identifier).catch(() => {});

      const acao = resposta.actionIdentifier;
      if (acao === 'tomei' || acao === 'adiar' || acao === 'pular') escolher(acao, content.data);
      else mostrar(content.data); // tocou no aviso: abre a tela
    },
    [escolher]
  );

  useEffect(() => {
    const ultima = Notifications.getLastNotificationResponse(); // o toque que abriu o app
    if (ultima) responder(ultima);
    const toques = Notifications.addNotificationResponseReceivedListener(responder);
    const chegou = Notifications.addNotificationReceivedListener((n) => {
      if (n.request.content.data?.horarioId) mostrar(n.request.content.data);
    });
    return () => {
      toques.remove();
      chegou.remove();
    };
  }, [responder]);

  const dose = fila[0];
  return (
    <Modal visible={!!dose} animationType="slide" statusBarTranslucent onRequestClose={() => tirar(dose)}>
      <StatusBar barStyle="light-content" />
      {dose ? (
        <View style={[estilos.tela, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}>
          <AneisDecorativos tamanho={320} topo={-110} direita={-120} />
          <AneisDecorativos tamanho={280} topo={560} direita={220} />

          <View style={estilos.centro}>
            <View style={estilos.icone}>
              <MaterialCommunityIcons name="pill" size={34} color={estilos.dourado.color} />
            </View>
            <Text style={estilos.rotulo}>HORA DO REMÉDIO · {dose.hora}</Text>
            <Text style={estilos.nome} accessibilityRole="header">
              {dose.nome}
            </Text>
            <Text style={estilos.texto}>{dose.dose}</Text>
          </View>

          <View style={estilos.botoes}>
            <Pressable
              onPress={() => escolher('tomei', dose)}
              style={({ pressed }) => [estilos.botaoTomei, pressed && estilos.pressionado]}
              accessibilityRole="button"
              accessibilityLabel={`Tomei ${dose.nome}`}
            >
              <Ionicons name="checkmark" size={24} color={estilos.textoTomei.color} />
              <Text style={estilos.textoTomei}>Tomei</Text>
            </Pressable>
            <Pressable
              onPress={() => escolher('adiar', dose)}
              style={({ pressed }) => [estilos.botaoAdiar, pressed && estilos.pressionado]}
              accessibilityRole="button"
            >
              <Text style={estilos.textoAdiar}>Adiar {ADIAR_MINUTOS} minutos</Text>
            </Pressable>
            <Pressable
              onPress={() => escolher('pular', dose)}
              style={estilos.botaoPular}
              accessibilityRole="button"
              hitSlop={8}
            >
              <Text style={estilos.textoPular}>Pular esta dose</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </Modal>
  );
}
