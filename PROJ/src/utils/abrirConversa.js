// Abrir ligação e conversa com um contato (usado em Contatos e em Emergência).
import { Linking, Alert, Platform } from 'react-native';

// Tenta cada endereço em ordem e para no primeiro que abrir. Devolve true se algum abriu.
async function abrirPrimeiro(enderecos, aviso) {
  for (const endereco of enderecos) {
    try {
      await Linking.openURL(endereco);
      return true;
    } catch {
      // tenta o próximo
    }
  }
  Alert.alert('Não foi possível abrir', aviso);
  return false;
}

export const ligar = (telefone) =>
  abrirPrimeiro([`tel:${telefone}`], 'Este aparelho não consegue fazer ligações.');

// WhatsApp primeiro (o que a maioria usa); sem WhatsApp, o SMS do celular.
// Com `texto`, a mensagem já abre escrita: a pessoa só toca em enviar
// (nenhum app consegue enviar pelo WhatsApp sozinho).
export function abrirConversa(telefone, texto = '') {
  const t = encodeURIComponent(texto);
  const separador = Platform.OS === 'ios' ? '&' : '?'; // o SMS do iPhone e o do Android escrevem diferente
  return abrirPrimeiro(
    [
      `whatsapp://send?phone=55${telefone}${texto ? `&text=${t}` : ''}`,
      `sms:${telefone}${texto ? `${separador}body=${t}` : ''}`,
    ],
    'Não achamos o WhatsApp nem o app de mensagens.'
  );
}
