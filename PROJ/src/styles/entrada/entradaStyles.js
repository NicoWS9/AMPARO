import { StyleSheet } from 'react-native';
import { cores } from '../tema';

// Estilos só do Login e do "Esqueci minha senha".
// O resto (fundo creme, título, campos, botão azul com texto dourado) vem do tema
// e do cadastroStyles, para as telas de entrada ficarem iguais ao cadastro.
export const estilosEntrada = StyleSheet.create({
  // Título um pouco mais abaixo do topo, para respirar
  titulos: { gap: 6, marginTop: 12 },

  // "Esqueci minha senha", alinhado à direita embaixo do campo da senha
  linkDireita: { alignSelf: 'flex-end', paddingVertical: 6 },
  linkCentro: { alignSelf: 'center', paddingVertical: 6 },
  linkTexto: { fontSize: 15, fontWeight: '800', color: cores.azulMarinho },
  linkApagado: { color: cores.textoSuave },

  // Caixa "Mandamos um SMS para..."
  aviso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: cores.branco,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: cores.borda,
    padding: 14,
  },
  avisoIcone: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: cores.azulMarinho,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avisoTexto: { flex: 1, fontSize: 15, lineHeight: 21, color: cores.textoEscuro },
  avisoDestaque: { fontWeight: '800' },
});
