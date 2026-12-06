import { StyleSheet, Platform } from 'react-native';

// Cores e fonte da tela Humor do dia (mesmo visual da tela de Medicamentos).
// Se o seu tema.js já tiver essas cores, troque os valores aqui por elas.
export const COR = {
  fundo: '#F6F1E7',
  marinho: '#1B2F5E',
  dourado: '#B8860B',
  texto: '#1F2D3D',
  textoSuave: '#5F6B7A',
  branco: '#FFFFFF',
};
export const FONTE_TITULO = Platform.select({ ios: 'Georgia', android: 'serif', default: 'serif' });

// Cor do círculo e do rosto de cada tipo de resposta
export const TONS = {
  azul: { fundo: '#E3E9F5', icone: '#1B2F5E' },
  amarelo: { fundo: '#F6E7C1', icone: '#8A6A12' },
  rosa: { fundo: '#F3D9D5', icone: '#B03A2E' },
};

export const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: COR.fundo },
  conteudo: { paddingHorizontal: 20, paddingBottom: 130 },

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
  subtitulo: { fontSize: 15, lineHeight: 21, color: COR.textoSuave, marginBottom: 18 },
  enviado: { fontWeight: '800', color: '#2F6B45' },

  // Opções
  opcao: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COR.branco,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'transparent',
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 12,
    minHeight: 64,
  },
  opcaoSelecionada: { borderColor: COR.marinho },
  circuloIcone: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  textoOpcao: { flex: 1, fontSize: 17, fontWeight: '700', color: COR.texto },

  // Botão "Pular por hoje"
  botaoPular: {
    minHeight: 56,
    borderRadius: 28,
    backgroundColor: COR.marinho,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  textoPular: { color: COR.branco, fontSize: 16, fontWeight: '700' },
});