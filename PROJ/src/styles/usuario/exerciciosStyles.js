import { StyleSheet } from 'react-native';

import { corMedicamentos as COR } from './medicamentosStyles';
import { cores, fonteSerifada } from '../tema';

// O fundo, o botão de voltar e os avisos vêm de estilosMedicamentos: aqui só o que é desta tela.
export const estilosExercicios = StyleSheet.create({
  cabecalho: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 16 },

  // Cartão azul do topo
  hero: { backgroundColor: COR.marinho, borderRadius: 22, padding: 20, marginBottom: 16, overflow: 'hidden' },
  heroTitulo: { fontFamily: fonteSerifada, fontSize: 24, lineHeight: 30, fontWeight: '700', color: COR.branco },
  heroTexto: { fontSize: 14, color: 'rgba(255,255,255,0.8)', marginTop: 4 },
  progresso: { flexDirection: 'row', gap: 6, marginTop: 16 },
  segmento: { flex: 1, height: 6, borderRadius: 3, backgroundColor: COR.trilho },
  segmentoFeito: { backgroundColor: COR.progresso },

  // Um exercício
  cartao: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COR.branco,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: 'transparent',
    padding: 14,
    marginBottom: 12,
  },
  cartaoProximo: { borderColor: COR.marinho },
  icone: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COR.marinhoClaro,
    marginRight: 12,
  },
  nome: { fontSize: 17, fontWeight: '700', color: COR.texto },
  detalhe: { fontSize: 13, color: COR.textoSuave, marginTop: 2 },
  canal: { fontSize: 12, color: COR.textoSuave, marginTop: 2 },
  // Botão de play redondo (48 de toque): cheio no próximo, contorno nos outros
  play: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: COR.marinho,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  playCheio: { backgroundColor: COR.marinho },
  playDesativado: { opacity: 0.35 },

  // Dica do dia
  dica: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: '#F6E3B8',
    borderRadius: 18,
    padding: 16,
    marginTop: 4,
  },
  dicaIcone: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dicaTitulo: { fontSize: 15, fontWeight: '700', color: cores.ouroEscuro },
  dicaTexto: { fontSize: 14, color: COR.texto, marginTop: 2 },
});
