import { StyleSheet, Platform } from 'react-native';

// Cores e fonte usadas só na tela de Medicamentos
export const corMedicamentos = {
  fundo: '#F6F1E7',
  marinho: '#1B2F5E',
  marinhoClaro: '#E3E9F5',
  branco: '#FFFFFF',
  tomado: '#F1EADB',
  texto: '#1F2D3D',
  textoSuave: '#5F6B7A',
  dourado: '#B8860B',
  trilho: 'rgba(255,255,255,0.18)',
  progresso: '#E8B84A',
};

const COR = corMedicamentos;

const FONTE_TITULO = Platform.select({ ios: 'Georgia', android: 'serif', default: 'serif' });

export const estilosMedicamentos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: COR.fundo },
  conteudo: { paddingHorizontal: 20, paddingBottom: 24 },

  cabecalho: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 16 },
  botaoCircular: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COR.branco,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  botaoAdicionar: { backgroundColor: COR.marinho },
  data: { fontSize: 12, fontWeight: '700', letterSpacing: 1, color: COR.dourado, marginBottom: 2 },
  titulo: { fontFamily: FONTE_TITULO, fontSize: 32, lineHeight: 36, fontWeight: '700', color: COR.texto },

  resumo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COR.marinho,
    borderRadius: 24,
    padding: 20,
    marginBottom: 16,
  },
  resumoFracao: { color: COR.branco, fontSize: 14, fontWeight: '700' },
  resumoTitulo: { fontFamily: FONTE_TITULO, color: COR.branco, fontSize: 22, fontWeight: '700' },
  resumoSub: { color: 'rgba(255,255,255,0.8)', fontSize: 14, marginTop: 4 },

  cartao: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COR.branco,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'transparent',
    paddingVertical: 16,
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  cartaoTomado: { backgroundColor: COR.tomado },
  cartaoProximo: { borderColor: COR.marinho },

  hora: { fontFamily: FONTE_TITULO, fontSize: 22, fontWeight: '700', color: COR.texto, width: 72 },
  nome: { fontSize: 17, fontWeight: '700', color: COR.texto },
  dose: { fontSize: 13, color: COR.textoSuave, marginTop: 2 },

  botaoAcao: {
    minWidth: 92,
    height: 44,
    borderRadius: 22,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    marginLeft: 8,
  },
  botaoTomei: { backgroundColor: COR.marinho },
  botaoTomeiContorno: { backgroundColor: COR.branco, borderWidth: 2, borderColor: COR.marinho },
  textoTomei: { color: COR.branco, fontSize: 15, fontWeight: '700' },
  botaoTomado: { backgroundColor: COR.marinhoClaro },
  textoTomado: { color: COR.marinho, fontSize: 14, fontWeight: '700', marginLeft: 4 },

  // Mensagem quando não há remédios ou quando deu erro ao carregar
  aviso: {
    backgroundColor: COR.branco,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
  },
  avisoTitulo: {
    fontFamily: FONTE_TITULO,
    fontSize: 20,
    fontWeight: '700',
    color: COR.texto,
    textAlign: 'center',
  },
  avisoTexto: { fontSize: 14, color: COR.textoSuave, textAlign: 'center', marginTop: 6 },
  botaoTentar: {
    marginTop: 16,
    height: 44,
    borderRadius: 22,
    paddingHorizontal: 20,
    backgroundColor: COR.marinho,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoTentar: { color: COR.branco, fontSize: 15, fontWeight: '700' },
});