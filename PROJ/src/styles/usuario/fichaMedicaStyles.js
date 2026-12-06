import { StyleSheet, Platform } from 'react-native';

// Cores e fonte da tela Minha ficha médica (mesmo visual das outras telas).
// Se o seu tema.js já tiver essas cores, troque os valores aqui por elas.
export const COR = {
  fundo: '#F6F1E7',
  marinho: '#1B2F5E',
  dourado: '#B8860B',
  texto: '#1F2D3D',
  textoSuave: '#5F6B7A',
  branco: '#FFFFFF',
  vermelho: '#B03A2E',
  avisoFundo: '#F8E4E1',
  borda: '#E3D9C6',
};
export const FONTE_TITULO = Platform.select({ ios: 'Georgia', android: 'serif', default: 'serif' });

export const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: COR.fundo },
  conteudo: { paddingHorizontal: 20 },

  // Cabeçalho
  cabecalho: { flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  botaoVoltar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COR.branco,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  rotulo: { fontSize: 12, fontWeight: '800', letterSpacing: 1, color: COR.dourado },
  titulo: {
    fontFamily: FONTE_TITULO,
    fontSize: 28,
    lineHeight: 33,
    fontWeight: '700',
    color: COR.texto,
  },

  // Aviso rosa
  aviso: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COR.avisoFundo,
    borderRadius: 14,
    padding: 14,
    marginBottom: 18,
  },
  avisoTexto: { flex: 1, marginLeft: 10, fontSize: 14, lineHeight: 20, color: COR.vermelho },

  // Campos
  rotuloCampo: { fontSize: 15, fontWeight: '800', color: COR.texto, marginBottom: 8, marginTop: 6 },
  campo: {
    backgroundColor: COR.branco,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COR.borda,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 50,
    fontSize: 16,
    color: COR.texto,
    marginBottom: 12,
  },

  // Tipo sanguíneo
  grade: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5, marginBottom: 8 },
  tipo: {
    width: '25%',
    paddingHorizontal: 5,
    marginBottom: 10,
  },
  tipoBotao: {
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: COR.marinho,
    backgroundColor: COR.branco,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipoBotaoAtivo: { backgroundColor: COR.marinho },
  tipoTexto: { fontSize: 16, fontWeight: '800', color: COR.marinho },
  tipoTextoAtivo: { color: COR.branco },

  // Botão salvar
  botaoSalvar: {
    minHeight: 56,
    borderRadius: 28,
    backgroundColor: COR.marinho,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  textoSalvar: { color: COR.branco, fontSize: 16, fontWeight: '700' },
});