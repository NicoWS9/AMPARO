import { StyleSheet } from 'react-native';

import { corMedicamentos as COR } from './usuario/medicamentosStyles';
import { fonteSerifada } from './tema';

const DOURADO = COR.progresso; // '#E8B84A'

export const estilosAlarme = StyleSheet.create({
  dourado: { color: DOURADO },

  tela: { flex: 1, backgroundColor: COR.marinho, paddingHorizontal: 24, overflow: 'hidden' },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  icone: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 2,
    borderColor: DOURADO,
    backgroundColor: 'rgba(232,184,74,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  rotulo: { fontSize: 14, fontWeight: '800', letterSpacing: 1.2, color: DOURADO },
  nome: {
    fontFamily: fonteSerifada,
    fontSize: 38,
    lineHeight: 44,
    fontWeight: '700',
    color: COR.branco,
    textAlign: 'center',
    marginTop: 8,
  },
  texto: { fontSize: 20, lineHeight: 28, color: 'rgba(255,255,255,0.9)', textAlign: 'center', marginTop: 8 },

  // Botões grandes (64 de altura): o principal em destaque, "Pular" discreto e longe do "Tomei"
  botoes: { gap: 12 },
  botaoTomei: {
    height: 64,
    borderRadius: 32,
    backgroundColor: DOURADO,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoTomei: { color: COR.marinho, fontSize: 20, fontWeight: '800' },
  botaoAdiar: {
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: DOURADO,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoAdiar: { color: COR.branco, fontSize: 18, fontWeight: '700' },
  botaoPular: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  textoPular: { color: 'rgba(255,255,255,0.85)', fontSize: 16, fontWeight: '700' },
  pressionado: { opacity: 0.85 },
});
