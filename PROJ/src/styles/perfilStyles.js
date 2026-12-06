import { StyleSheet, Platform } from 'react-native';

// Cores e fonte da tela de Perfil (mesmo visual da tela de Medicamentos).
// Se o seu tema.js já tiver essas cores, troque os valores aqui por elas.
export const COR = {
  fundo: '#F6F1E7',
  marinho: '#1B2F5E',
  dourado: '#B8860B',
  douradoClaro: '#E8B84A',
  texto: '#1F2D3D',
  textoSuave: '#5F6B7A',
  branco: '#FFFFFF',
  vermelho: '#B03A2E',
};
export const FONTE_TITULO = Platform.select({ ios: 'Georgia', android: 'serif', default: 'serif' });

// Cor do círculo e do ícone de cada linha da lista
export const TONS = {
  rosa: { fundo: '#F3D9D5', icone: '#B03A2E' },
  lilas: { fundo: '#E6E0F5', icone: '#7B63C9' },
  azul: { fundo: '#DCE8F7', icone: '#2B7BD6' },
  amarelo: { fundo: '#F6E3B8', icone: '#B7791F' },
};

export const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: COR.fundo },
  conteudo: { paddingHorizontal: 20, paddingTop: 12 },

  // Cabeçalho
  rotulo: { fontSize: 12, fontWeight: '800', letterSpacing: 1, color: COR.dourado },
  titulo: {
    fontFamily: FONTE_TITULO,
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '700',
    color: COR.texto,
    marginBottom: 16,
  },

  // Cartão azul com o nome
  cartaoPerfil: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COR.marinho,
    borderRadius: 24,
    padding: 18,
    marginBottom: 18,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    borderColor: COR.douradoClaro,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  avatarLetra: {
    fontFamily: FONTE_TITULO,
    fontSize: 30,
    fontWeight: '700',
    color: COR.douradoClaro,
  },
  nome: { fontFamily: FONTE_TITULO, fontSize: 24, fontWeight: '700', color: COR.branco },
  telefone: { fontSize: 13, color: 'rgba(255,255,255,0.75)', marginTop: 2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 },
  chip: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginRight: 8,
    marginBottom: 4,
  },
  chipTexto: { color: COR.branco, fontSize: 12, fontWeight: '600' },

  // Linhas da lista
  linha: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COR.branco,
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 12,
    minHeight: 64,
  },
  linhaPressionada: { opacity: 0.85 },
  circuloIcone: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  linhaTexto: { flex: 1, fontSize: 17, fontWeight: '700', color: COR.marinho },

  // Botão sair
  botaoSair: {
    minHeight: 56,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: COR.vermelho,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
  },
  textoSair: { color: COR.vermelho, fontSize: 16, fontWeight: '700' },
});