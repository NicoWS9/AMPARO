import { StyleSheet } from 'react-native';

import { corMedicamentos as COR } from './medicamentosStyles';
import { cores, fonteSerifada } from '../tema';

const BORDA_BEGE = '#D5CBB8';

// Botão com contorno azul (setas do horário, "Adicionar", dia não escolhido)
const contorno = {
  borderWidth: 1.5,
  borderColor: COR.marinho,
  backgroundColor: COR.branco,
  alignItems: 'center',
  justifyContent: 'center',
};

export const estilosNovoMedicamento = StyleSheet.create({
  tela: { flex: 1, backgroundColor: COR.fundo },
  conteudo: { paddingHorizontal: 20, gap: 20 },

  // Cabeçalho
  cabecalho: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  passo: { fontSize: 11, fontWeight: '700', letterSpacing: 1.2, color: COR.dourado },
  titulo: { fontFamily: fonteSerifada, fontSize: 28, fontWeight: '700', color: COR.marinho },

  rotulo: { fontSize: 15, fontWeight: '700', color: COR.marinho, marginBottom: 8 },
  erro: { color: cores.emergencia, fontSize: 14, marginTop: 6 },

  // Quantos por vez
  cartao: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COR.branco,
    borderRadius: 16,
    padding: 16,
  },
  cartaoTitulo: { fontSize: 15, fontWeight: '700', color: COR.marinho },
  cartaoSub: { fontSize: 13, color: COR.textoSuave },
  // Número de dias digitável: mesma letra da quantidade, com fundo bege de campo
  diasDigitados: {
    width: 64,
    height: 46,
    marginHorizontal: 8,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: BORDA_BEGE,
    backgroundColor: COR.tomado,
    padding: 0,
  },
  botaoMenos: { ...contorno, width: 46, height: 46, borderRadius: 23 },
  botaoMais: { ...contorno, width: 46, height: 46, borderRadius: 23, backgroundColor: COR.marinho },
  quantidade: {
    fontFamily: fonteSerifada,
    fontSize: 24,
    fontWeight: '700',
    color: COR.marinho,
    width: 44,
    textAlign: 'center',
  },

  // Primeira dose do dia
  seletor: { backgroundColor: COR.branco, borderRadius: 16, padding: 16 },
  seletorDica: { fontSize: 13, color: COR.textoSuave, marginBottom: 10 },
  relogio: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 12 },
  coluna: { alignItems: 'center', gap: 8 },
  seta: { ...contorno, width: 88, height: 40, borderRadius: 10 },
  digitos: {
    width: 88,
    height: 72,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: BORDA_BEGE,
    backgroundColor: COR.tomado,
    textAlign: 'center',
    fontFamily: fonteSerifada,
    fontSize: 36,
    fontWeight: '700',
    color: COR.marinho,
  },
  doisPontos: { fontFamily: fonteSerifada, fontSize: 32, fontWeight: '700', color: COR.marinho },
  legenda: { fontSize: 12, color: COR.textoSuave },

  // De quanto em quanto tempo (2 por linha; "1 vez por dia" ocupa a linha toda)
  subrotulo: { fontSize: 13, color: COR.textoSuave, marginBottom: 10 },
  grade: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  opcaoGrade: { flexBasis: '40%', height: 56 },
  opcaoInteira: { flexBasis: '100%' },

  // Resumo azul com os horários calculados
  resumo: { backgroundColor: COR.marinho, borderRadius: 20, padding: 18, gap: 14 },
  resumoTopo: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  resumoTitulo: { flex: 1, fontSize: 15, fontWeight: '700', color: COR.progresso },
  resumoSelo: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    color: COR.branco,
    fontSize: 13,
    fontWeight: '700',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    overflow: 'hidden',
  },
  resumoHorarios: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  resumoHorario: {
    flexBasis: '30%',
    flexGrow: 1,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 12,
    paddingVertical: 10,
  },
  resumoHora: { fontFamily: fonteSerifada, fontSize: 22, fontWeight: '700', color: COR.branco },
  resumoPeriodo: { fontSize: 12, fontWeight: '700', color: COR.progresso },
  resumoDuracao: { fontSize: 15, fontWeight: '700', color: COR.branco },
  resumoRodape: { fontSize: 13, color: 'rgba(255,255,255,0.8)' },

  // Dias
  linhaBotoes: { flexDirection: 'row', gap: 10 },
  opcao: { ...contorno, flex: 1, height: 52, borderRadius: 14 },
  chip: { ...contorno, width: 40, height: 40, borderRadius: 20 },
  opcaoAtiva: { backgroundColor: COR.marinho },
  textoOpcao: { fontSize: 15, fontWeight: '700', color: COR.marinho },
  textoOpcaoAtiva: { color: COR.branco },
  chips: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },

  // Salvar
  erroGeral: { color: cores.emergencia, fontSize: 15, textAlign: 'center' },
  botaoSalvar: {
    height: 60,
    borderRadius: 30,
    backgroundColor: COR.marinho,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botaoDesativado: { opacity: 0.6 },
  textoSalvar: { color: COR.branco, fontSize: 17, fontWeight: '700' },
});
