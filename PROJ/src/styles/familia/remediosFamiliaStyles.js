import { StyleSheet } from 'react-native';
import { cores, fonteSerifada, sombraPadrao } from '../tema';

// Tela "Remédios da Maria" do familiar
export const estilosRemediosFamilia = StyleSheet.create({
  container: { flex: 1, backgroundColor: cores.fundoCreme },
  conteudo: { paddingHorizontal: 16, paddingTop: 12, gap: 12 },
  pressionado: { opacity: 0.85, transform: [{ scale: 0.99 }] },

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
  subtitulo: { fontSize: 15, lineHeight: 21, color: cores.textoSuave, marginBottom: 4 },

  // ----- cartão de cada remédio -----
  cartao: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: cores.branco,
    borderRadius: 20,
    padding: 16,
    ...sombraPadrao,
  },
  icone: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: cores.lilasFundo,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textos: { flex: 1, gap: 2 },
  nome: { fontSize: 18, fontWeight: '800', color: cores.textoEscuro },
  detalhe: { fontSize: 14, color: cores.textoSuave },

  // ----- "+ Adicionar remédio" (borda tracejada) -----
  adicionar: {
    minHeight: 60,
    borderRadius: 20,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: cores.lilasBorda,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  adicionarTexto: { fontSize: 17, fontWeight: '800', color: cores.azulMarinho },

  // ----- carregando / erro / vazio -----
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
    height: 48,
    paddingHorizontal: 22,
    borderRadius: 24,
    backgroundColor: cores.azulMarinho,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botaoTentarTexto: { fontSize: 16, fontWeight: '800', color: cores.ouro },
});
