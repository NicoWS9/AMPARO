// Configurações compartilhadas pelas telas de Emergência e Ajuda enviada.
// Coloque este arquivo em src/utils/emergenciaConfig.js
import { Linking, Alert } from 'react-native';

// true  = ao pedir ajuda, o app abre o telefone do celular já com o número
//         preenchido, para completar a ligação.
// false = não liga; só mostra um aviso (use para apresentar sem ligar).
export const LIGAR_DE_VERDADE = true;

// true  = mostra dados de exemplo do protótipo na tela "Ajuda pedida"
//         (família avisada, localização, Carlos a caminho).
// false = só mostra como concluído o que realmente aconteceu.
export const MODO_DEMONSTRACAO = true;

// ATENÇÃO: com LIGAR_DE_VERDADE = true, este número será discado de verdade.
// Para TESTAR sem ligar para o SAMU, troque por um número seu, por exemplo '11999998888'.
// Antes de entregar o app, volte para '192'.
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