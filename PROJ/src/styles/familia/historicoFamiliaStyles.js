import { StyleSheet } from 'react-native';
import { cores, fonteSerifada, sombraPadrao } from '../tema';

// Cores dos quadradinhos do gráfico
export const coresGrafico = {
  tomado: cores.azulMarinho,
  naoTomado: '#D9DEEA',
  pendente: cores.ouro,
};

// Tela "Histórico" do familiar
export const estilosHistorico = StyleSheet.create({
  container: { flex: 1, backgroundColor: cores.fundoCreme },
  conteudo: { paddingHorizontal: 16, paddingTop: 12, gap: 12 },

  // ----- cabeçalho -----
  etiqueta: {
    alignSelf: 'flex-start',
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: cores.lilasFundo,
  },
  etiquetaTexto: { fontSize: 12, fontWeight: '800', color: cores.lilasEscuro },
  titulo: { fontFamily: fonteSerifada, fontSize: 30, fontWeight: '800', color: cores.textoEscuro, marginTop: 6 },

  // ----- cartão branco -----
  cartao: { backgroundColor: cores.branco, borderRadius: 20, padding: 16, gap: 12, ...sombraPadrao },

  // ----- gráfico dos 7 dias -----
  numero: { fontFamily: fonteSerifada, fontSize: 28, fontWeight: '800', color: cores.textoEscuro },
  numeroLegenda: { fontSize: 14, color: cores.textoSuave, marginTop: -8 },
  grafico: { flexDirection: 'row', gap: 6, alignItems: 'flex-end', minHeight: 80 },
  coluna: { flex: 1, alignItems: 'stretch', gap: 6 },
  quadrados: { gap: 4, justifyContent: 'flex-end' },
  quadrado: { height: 16, borderRadius: 4 },
  semDoses: { height: 4, borderRadius: 2, backgroundColor: cores.borda },
  diaRotulo: { fontSize: 12, fontWeight: '600', color: cores.textoSuave, textAlign: 'center' },
  diaHoje: { fontWeight: '800', color: cores.textoEscuro },
  legenda: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  legendaItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendaCor: { width: 12, height: 12, borderRadius: 3 },
  legendaTexto: { fontSize: 13, color: cores.textoSuave },

  // ----- seções -----
  secaoTitulo: { fontFamily: fonteSerifada, fontSize: 22, fontWeight: '800', color: cores.textoEscuro, marginTop: 6 },
  secaoSub: { fontSize: 14, color: cores.textoSuave, marginTop: -8 },

  // ----- "Por remédio" -----
  remedioLinha: { gap: 6 },
  remedioTopo: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  remedioNome: { flex: 1, fontSize: 16, fontWeight: '700', color: cores.textoEscuro },
  remedioConta: { fontSize: 15, fontWeight: '800', color: cores.textoEscuro },
  barra: { height: 8, borderRadius: 4, backgroundColor: '#ECEEF3', overflow: 'hidden' },
  barraCheia: { height: 8, borderRadius: 4 },

  // ----- "Precisa de atenção" -----
  evento: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: cores.branco,
    borderRadius: 18,
    padding: 14,
    ...sombraPadrao,
  },
  eventoIcone: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  eventoTitulo: { fontSize: 16, fontWeight: '800', color: cores.textoEscuro },
  eventoSub: { fontSize: 13, color: cores.textoSuave, marginTop: 2 },

  // ----- carregando / erro / vazio -----
  aviso: { alignItems: 'center', gap: 10, backgroundColor: cores.branco, borderRadius: 18, padding: 20, ...sombraPadrao },
  avisoTexto: { fontSize: 16, lineHeight: 22, color: cores.textoEscuro, textAlign: 'center' },
  botaoTentar: {
    height: 48,
    paddingHorizontal: 22,
    borderRadius: 24,
    backgroundColor: cores.azulMarinho,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botaoTentarTexto: { fontSize: 16, fontWeight: '800', color: cores.ouro },
});
