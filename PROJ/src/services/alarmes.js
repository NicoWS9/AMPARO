// Alarmes de remédio com as notificações locais do próprio celular (expo-notifications).
// O celular toca e mostra o aviso na hora certa MESMO com o app fechado: quem dispara é o sistema.
// O app só precisa agendar de novo de vez em quando (toda vez que abre ou a lista muda).
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

import { isoDoDia } from '../utils/formularios';

const CANAL = 'remedios'; // Android: canal com som e prioridade máxima
const CATEGORIA = 'dose'; // os botões que aparecem no próprio aviso
export const ADIAR_MINUTOS = 10;
const DIAS_A_FRENTE = 7;
const LIMITE = 60; // o iPhone guarda no máximo 64 avisos agendados

// Com o app ABERTO na hora do remédio: toca o som, mas no lugar do aviso de cima aparece a tela de alarme.
// Já o lembrete da família ("Joao te cutucou") aparece como aviso normal, porque não tem tela própria.
Notifications.setNotificationHandler({
  handleNotification: async (notificacao) => ({
    shouldShowBanner: notificacao.request.content.data?.tipo === 'lembrete',
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// Pede permissão e cria o canal e os botões. Devolve true se a pessoa deixou.
export async function prepararAlarmes() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CANAL, {
      name: 'Hora do remédio',
      importance: Notifications.AndroidImportance.MAX,
      sound: 'default',
      vibrationPattern: [0, 600, 300, 600, 300, 600],
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      bypassDnd: true,
    });
  }
  try {
    await Notifications.setNotificationCategoryAsync(CATEGORIA, [
      { identifier: 'tomei', buttonTitle: '✓ Tomei', options: { opensAppToForeground: true } },
      { identifier: 'adiar', buttonTitle: `Adiar ${ADIAR_MINUTOS} min`, options: { opensAppToForeground: true } },
      { identifier: 'pular', buttonTitle: 'Pular', options: { opensAppToForeground: true } },
    ]);
  } catch {
    // sem os botões, tocar no aviso ainda abre a tela de alarme
  }
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

// As doses dos próximos dias, em ordem, a partir da lista da agenda
// (cada remédio com horarioId, hora, dias da semana, início e fim do tratamento).
// `registradasHoje`: horarioIds já tomados ou pulados hoje (esses não tocam mais hoje).
export function proximasDoses(medicamentos, registradasHoje, agora = new Date()) {
  const doses = [];
  for (let i = 0; i < DIAS_A_FRENTE; i++) {
    const dia = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + i);
    const iso = isoDoDia(dia);
    for (const m of medicamentos) {
      if (m.dias !== null && !m.dias.includes(dia.getDay())) continue;
      if (iso < m.inicio || (m.fim !== null && iso > m.fim)) continue;
      if (i === 0 && registradasHoje.has(m.horarioId)) continue;
      const [h, min] = m.hora.split(':').map(Number);
      const quando = new Date(dia.getFullYear(), dia.getMonth(), dia.getDate(), h, min);
      if (quando > agora) doses.push({ ...m, quando });
    }
  }
  return doses.sort((a, b) => a.quando - b.quando).slice(0, LIMITE);
}

const conteudo = (dose) => ({
  title: `Hora do remédio · ${dose.hora}`,
  body: `${dose.nome} · ${dose.dose}`,
  data: { horarioId: dose.horarioId, nome: dose.nome, dose: dose.dose, hora: dose.hora },
  categoryIdentifier: CATEGORIA,
  sound: 'default',
  priority: Notifications.AndroidNotificationPriority.MAX,
});

// Troca todos os alarmes agendados pelos de `doses`.
// Os adiados ("Adiar 10 min") continuam, a não ser que a dose já tenha sido tomada ou pulada hoje.
export async function agendarAlarmes(doses, registradasHoje) {
  const agendados = await Notifications.getAllScheduledNotificationsAsync();
  const manter = (n) =>
    n.identifier.startsWith('adiado-') && !registradasHoje.has(n.content.data?.horarioId);
  await Promise.all(
    agendados.filter((n) => !manter(n)).map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier))
  );
  for (const dose of doses) {
    await Notifications.scheduleNotificationAsync({
      content: conteudo(dose),
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: dose.quando, channelId: CANAL },
    });
  }
}

// Ao sair da conta: nenhum alarme dessa pessoa pode continuar tocando neste celular
export const cancelarAlarmes = () => Notifications.cancelAllScheduledNotificationsAsync();

// "Adiar 10 minutos": o mesmo alarme toca de novo daqui a 10 minutos
export function adiarAlarme(dose) {
  return Notifications.scheduleNotificationAsync({
    identifier: `adiado-${dose.horarioId}-${Date.now()}`,
    content: conteudo(dose),
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: ADIAR_MINUTOS * 60,
      channelId: CANAL,
    },
  });
}
