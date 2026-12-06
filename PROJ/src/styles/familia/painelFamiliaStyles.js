import { StyleSheet } from 'react-native';
import { cores, fonteSerifada, sombraPadrao } from '../tema';

// Cores dos selos de situação de cada dose
export const coresSituacao = {
  tomado: { fundo: '#E3F1E7', texto: '#2F6B45' },
  atrasado: { fundo: cores.emergenciaSuave, texto: cores.emergencia },
  pendente: { fundo: '#F6E3B8', texto: cores.ouroEscuro },
  pulado: { fundo: '#ECEEF3', texto: cores.textoSuave },
};

// Painel do familiar. Segue o visual do Início do usuário (fundo creme, cartão azul-marinho,
// títulos serifados), com o lilás do perfil "família" nos detalhes.
export const estilosPainel = StyleSheet.create({
  container: { flex: 1, backgroundColor: cores.fundoCreme },
  conteudo: { paddingHorizontal: 16, paddingTop: 12, gap: 14 },
  pressionado: { opacity: 0.85, transform: [{ scale: 0.99 }] },

  // ----- cabeçalho -----
  cabecalho: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 4 },
  modo: { fontSize: 12, fontWeight: '800', letterSpacing: 1.2, color: cores.lilasEscuro, marginBottom: 2 },
  saudacao: { fontFamily: fonteSerifada, fontSize: 32, fontWeight: '800', color: cores.textoEscuro },
  botaoTopo: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: cores.branco,
    alignItems: 'center',
    justifyContent: 'center',
    ...sombraPadrao,
  },

  // ----- cartão da pessoa acompanhada -----
  heroCard: {
    backgroundColor: cores.azulMarinho,
    borderRadius: 24,
    padding: 18,
    overflow: 'hidden',
    ...sombraPadrao,
  },
  circulo: {
    position: 'absolute',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  pessoa: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: cores.ouro,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarTexto: { fontFamily: fonteSerifada, fontSize: 22, fontWeight: '800', color: cores.ouro },
  pessoaNome: { fontFamily: fonteSerifada, fontSize: 26, fontWeight: '800', color: cores.branco },
  pessoaAtualizado: { fontSize: 13, color: cores.textoClaro, marginTop: 2 },

  resumo: {
    marginTop: 16,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 16,
    padding: 14,
    gap: 10,
  },
  resumoTexto: { fontSize: 15, color: cores.textoClaro },
  resumoDestaque: { fontWeight: '800', color: cores.ouro },
  progresso: { flexDirection: 'row', gap: 8 },
  segmento: { flex: 1, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.22)' },
  segmentoAtivo: { backgroundColor: cores.ouro },

  botoes: { flexDirection: 'row', gap: 10, marginTop: 16 },
  botaoLigar: {
    flex: 1,
    height: 52,
    borderRadius: 18,
    backgroundColor: cores.ouro,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  botaoLigarTexto: { fontSize: 17, fontWeight: '800', color: cores.azulTinta },
  botaoLembrete: {
    flex: 1.4,
    height: 52,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.45)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  botaoLembreteTexto: { fontSize: 16, fontWeight: '700', color: cores.branco },

  // ----- seções -----
  secaoTitulo: {
    fontFamily: fonteSerifada,
    fontSize: 22,
    fontWeight: '800',
    color: cores.textoEscuro,
    marginTop: 6,
  },

  // ----- linha de remédio -----
  dose: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: cores.branco,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: 'transparent',
    padding: 14,
    ...sombraPadrao,
  },
  doseAtrasada: { borderColor: cores.emergencia },
  doseHora: { fontFamily: fonteSerifada, fontSize: 20, fontWeight: '800', color: cores.textoEscuro, width: 62 },
  doseDivisoria: { width: 1, alignSelf: 'stretch', backgroundColor: cores.borda },
  doseTextos: { flex: 1 },
  doseNome: { fontSize: 17, fontWeight: '800', color: cores.textoEscuro },
  doseDetalhe: { fontSize: 13, color: cores.textoSuave, marginTop: 2 },
  doseDetalheAtrasado: { color: cores.emergencia, fontWeight: '700' },
  selo: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 5, paddingHorizontal: 10, borderRadius: 12 },
  seloTexto: { fontSize: 12, fontWeight: '800' },

  // ----- emergências -----
  emergenciaCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: cores.branco,
    borderRadius: 18,
    padding: 14,
    ...sombraPadrao,
  },
  emergenciaIcone: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#E3F1E7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emergenciaTitulo: { fontSize: 16, fontWeight: '800', color: cores.textoEscuro },
  emergenciaSubtitulo: { fontSize: 13, color: cores.textoSuave, marginTop: 2 },
  // pedido de ajuda de verdade: borda e ícone vermelhos
  emergenciaAlerta: { borderWidth: 1.5, borderColor: cores.emergencia },
  emergenciaIconeAlerta: { backgroundColor: cores.emergenciaSuave },

  // ----- carregando / erro / lista vazia -----
  aviso: {
    alignItems: 'center',
    gap: 10,
    backgroundColor: cores.branco,
    borderRadius: 18,
    padding: 20,
    ...sombraPadrao,
  },
  avisoTexto: { fontSize: 16, lineHeight: 22, color: cores.textoEscuro, textAlign: 'center' },
  botaoTentar: {
    marginTop: 4,
    height: 48,
    paddingHorizontal: 22,
    borderRadius: 24,
    backgroundColor: cores.azulMarinho,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botaoTentarTexto: { fontSize: 16, fontWeight: '800', color: cores.ouro },
});
