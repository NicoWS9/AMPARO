// Recebe os lembretes ("cutucões") que a família manda pelo painel.
// Não desenha nada na tela: só pergunta ao servidor de tempos em tempos e, se tiver
// lembrete novo, mostra uma notificação no celular ("Joao te cutucou 👋").
//
// Limitação: o código do app só roda com o app ABERTO (ou recém-minimizado).
// Com o app fechado, o lembrete fica guardado no servidor e aparece assim que a pessoa abrir.
// Para chegar com o app fechado seria preciso notificação push (precisa de um build próprio do app).
import { useEffect } from 'react';
import { Alert, AppState, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

import { api } from '../services/api';

const SEGUNDOS_ENTRE_BUSCAS = 30;
const CANAL = 'familia'; // Android: canal próprio, separado do alarme de remédio

// No Android o canal precisa existir antes do aviso (criar de novo não tem problema)
async function prepararCanal() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CANAL, {
    name: 'Lembretes da família',
    importance: Notifications.AndroidImportance.HIGH,
    sound: 'default',
  });
}

async function mostrarNotificacao(lembrete) {
  const titulo = `${lembrete.de} te cutucou 👋`;
  const texto = 'Lembrete da família: confira se já tomou os remédios de hoje.';
  try {
    const { granted } = await Notifications.getPermissionsAsync();
    if (!granted) throw new Error('notificações bloqueadas');
    await prepararCanal();
    await Notifications.scheduleNotificationAsync({
      content: {
        title: titulo,
        body: texto,
        data: { tipo: 'lembrete' }, // o alarmes.js usa isso para mostrar como aviso normal
        sound: 'default',
      },
      // Sem data nem tempo = mostra NA HORA. Não pode ser agendado (nem para daqui a 1 segundo):
      // o agendarAlarmes cancela tudo o que está agendado e apagaria o cutucão antes de aparecer.
      trigger: { channelId: CANAL },
    });
  } catch {
    // Notificação bloqueada no celular: mostra uma janela dentro do app, para o lembrete não se perder
    Alert.alert(titulo, texto);
  }
}

async function buscar() {
  const resposta = await api.buscarLembretes();
  if (!resposta.ok) return; // sem internet: tenta na próxima
  for (const lembrete of resposta.lembretes) {
    await mostrarNotificacao(lembrete);
  }
}

export default function LembretesFamilia() {
  useEffect(() => {
    // (a permissão de notificação já é pedida pelo alarme de remédio)

    buscar();
    const relogio = setInterval(() => {
      if (AppState.currentState === 'active') buscar();
    }, SEGUNDOS_ENTRE_BUSCAS * 1000);

    // Ao voltar para o app, busca na hora (não espera os 30 s)
    const assinatura = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') buscar();
    });

    return () => {
      clearInterval(relogio);
      assinatura.remove();
    };
  }, []);

  return null;
}
