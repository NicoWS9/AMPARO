import { StyleSheet } from 'react-native';

import { corMedicamentos as COR } from './medicamentosStyles';
import { cores, fonteSerifada } from '../tema';

// Cores das bolinhas com a inicial (fundo + letra), uma por contato, em rodízio
export const CORES_AVATAR = [
  { fundo: COR.marinhoClaro, letra: COR.marinho },
  { fundo: '#F6E3B8', letra: cores.ouroEscuro },
  { fundo: cores.lilasFundo, letra: cores.lilasEscuro },
  { fundo: cores.emergenciaSuave, letra: cores.emergencia },
];

// O fundo, o botão de voltar e os avisos vêm de estilosMedicamentos: aqui só o que é desta tela.
export const estilosContatos = StyleSheet.create({
  cabecalho: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 16 },

  cartao: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COR.branco,
    borderRadius: 18,
    padding: 14,
    marginBottom: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  inicial: { fontFamily: fonteSerifada, fontSize: 22, fontWeight: '700' },
  nome: { fontSize: 17, fontWeight: '700', color: COR.texto },
  relacao: { fontSize: 13, color: COR.textoSuave, marginTop: 2 },

  seloEmergencia: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  textoEmergencia: { fontSize: 12, fontWeight: '700', color: cores.emergencia },

  // Mensagem (contorno) e ligar (cheio): 48 de toque cada, com espaço entre eles
  botaoMensagem: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: COR.marinho,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  botaoLigar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COR.marinho,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },

  botaoAdicionar: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 60,
    borderRadius: 18,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#C9BFAE',
    marginTop: 4,
  },
  textoAdicionar: { fontSize: 17, fontWeight: '700', color: COR.marinho },
});
