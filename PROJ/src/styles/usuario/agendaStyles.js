import { StyleSheet } from 'react-native';

import { corMedicamentos as COR } from './medicamentosStyles';
import { fonteSerifada } from '../tema';

// O fundo, o cabeçalho e os avisos vêm de estilosMedicamentos: aqui só o que é da Agenda.
export const estilosAgenda = StyleSheet.create({
  // Fileira dos 7 dias (segunda a domingo)
  semana: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  dia: {
    width: 44,
    paddingVertical: 8,
    borderRadius: 14,
    alignItems: 'center',
  },
  diaEscolhido: { backgroundColor: COR.marinho },
  diaNome: { fontSize: 12, color: COR.textoSuave },
  diaNumero: { fontFamily: fonteSerifada, fontSize: 20, fontWeight: '700', color: COR.marinho },
  diaTextoEscolhido: { color: COR.branco },

  tituloDia: { fontSize: 16, fontWeight: '700', color: COR.texto, marginBottom: 12 },

  // Um item do dia (remédio ou compromisso)
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COR.branco,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'transparent',
    paddingVertical: 14,
    paddingHorizontal: 14,
    marginBottom: 10,
  },
  itemProximo: { borderColor: COR.marinho },
  hora: { fontFamily: fonteSerifada, fontSize: 18, fontWeight: '700', color: COR.texto, width: 62 },
  icone: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    backgroundColor: COR.marinhoClaro,
  },
  itemTitulo: { fontSize: 16, fontWeight: '700', color: COR.texto },
  itemDetalhe: { fontSize: 13, color: COR.textoSuave, marginTop: 2 },

  // Selos "Tomado" e "Próximo"
  selo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginLeft: 8,
  },
  seloTomado: { backgroundColor: COR.marinhoClaro },
  seloProximo: { borderWidth: 1.5, borderColor: COR.marinho },
  seloPulado: { backgroundColor: '#EEE9DF' },
  seloTextoPulado: { color: COR.textoSuave },
  seloTexto: { fontSize: 12, fontWeight: '700', color: COR.marinho },
});
