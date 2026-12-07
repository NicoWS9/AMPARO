// Configurações compartilhadas pelas telas de Emergência e Ajuda enviada.
import { Linking, Alert } from 'react-native';

export const LIGAR_DE_VERDADE = true;
export const MODO_DEMONSTRACAO = true;

// ATENÇÃO: com LIGAR_DE_VERDADE = true, este número será discado de verdade.
export const NUMERO_SAMU = '192';

export const FAMILIAR_EXEMPLO = 'Carlos';

// Abre o telefone do celular com o número preenchido.
export async function ligarParaSamu() {
  if (!LIGAR_DE_VERDADE) {
    Alert.alert('Demonstração', `Aqui o app abriria o telefone para ligar para o ${NUMERO_SAMU}.`);
    return;
  }
  try {
    await Linking.openURL(`tel:${NUMERO_SAMU}`);
  } catch (e) {
    Alert.alert(
      'Não foi possível ligar',
      `Este aparelho não consegue fazer ligações. Ligue para o ${NUMERO_SAMU} por outro telefone.`
    );
  }
}