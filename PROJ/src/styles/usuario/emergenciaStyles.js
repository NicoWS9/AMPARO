import { StyleSheet, Platform } from 'react-native';

// Cores e fonte da tela de Emergência.
// Se o seu tema.js já tiver essas cores, troque os valores aqui por elas.
export const COR = {
  fundo: '#FCEAE6',
  vermelho: '#B03A2E',
  vermelhoEscuro: '#7A2018',
  texto: '#2B1512',
  textoSuave: '#6B5550',
  branco: '#FFFFFF',
  marinho: '#1B2F5E',
  linha: '#F0DDD8',
};
export const FONTE_TITULO = Platform.select({ ios: 'Georgia', android: 'serif', default: 'serif' });

export const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: COR.fundo },
  conteudo: { paddingHorizontal: 20, paddingBottom: 32 },

  // Cabeçalho (seta de voltar + rótulo)
  cabecalho: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, marginBottom: 12 },
  botaoVoltar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COR.branco,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rotulo: {
    marginLeft: 12,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1.2,
    color: COR.vermelho,
  },

  // Conteúdo centralizado na tela inteira (tela "Precisa de ajuda?")
  centro: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingBottom: 90, // espaço da barra inferior
  },

  // Textos
  titulo: {
    fontFamily: FONTE_TITULO,
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '700',
    color: COR.texto,
    textAlign: 'center',
  },
  subtitulo: {
    fontSize: 15,
    lineHeight: 21,
    color: COR.textoSuave,
    textAlign: 'center',
    marginTop: 6,
  },

  // Botão grande com anéis
  areaBotao: {
    height: 210,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    marginBottom: 24,
  },
  anelExterno: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: COR.vermelho,
    opacity: 0.1,
  },
  anelMedio: {
    position: 'absolute',
    width: 165,
    height: 165,
    borderRadius: 83,
    backgroundColor: COR.vermelho,
    opacity: 0.16,
  },
  botaoAjuda: {
    width: 128,
    height: 128,
    borderRadius: 64,
    backgroundColor: COR.vermelho,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: COR.vermelho,
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  textoBotaoAjuda: { color: COR.branco, fontSize: 17, fontWeight: '800', marginTop: 4 },
  subtextoBotaoAjuda: { color: COR.branco, fontSize: 11, marginTop: 2, textAlign: 'center' },

  // Botões de ação
  botaoContorno: {
    minHeight: 56,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: COR.vermelho,
    backgroundColor: COR.fundo,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  textoContorno: { color: COR.vermelho, fontSize: 16, fontWeight: '700', marginLeft: 8 },
  botaoPrimario: {
    minHeight: 56,
    borderRadius: 28,
    backgroundColor: COR.vermelho,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  textoPrimario: { color: COR.branco, fontSize: 16, fontWeight: '700', marginLeft: 8 },

  // Cartão da tela "Ajuda enviada"
  cartao: {
    backgroundColor: COR.branco,
    borderRadius: 20,
    padding: 18,
    marginTop: 24,
  },

  // Tela "Ajuda enviada"
  circuloConfirma: {
    alignSelf: 'center',
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: COR.vermelho,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    marginBottom: 16,
  },
  passo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COR.linha,
  },
  passoUltimo: { borderBottomWidth: 0 },
  iconePasso: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COR.marinho,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    marginTop: 1,
  },
  iconePassoPendente: { backgroundColor: COR.branco, borderWidth: 1.5, borderColor: COR.marinho },
  passoTitulo: { fontSize: 15, fontWeight: '800', color: COR.texto },
  passoDetalhe: { fontSize: 13, color: COR.textoSuave, marginTop: 2 },

  espaco: { height: 12 },
  rodape: { fontSize: 12, color: COR.textoSuave, textAlign: 'center', marginTop: 16, paddingHorizontal: 12 },

  // Prévia da mensagem na confirmação do "Só avisar minha família"
  previa: { backgroundColor: COR.fundo, borderRadius: 14, padding: 14 },
  textoPrevia: { fontSize: 16, lineHeight: 23, color: COR.texto },
});
