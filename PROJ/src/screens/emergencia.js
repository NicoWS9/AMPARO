import { View, Text, Pressable, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { estilos, COR } from '../styles/emergenciaStyles';
import { MODO_DEMONSTRACAO, ligarParaSamu } from '../utils/emergenciaConfig';

function horaAtual() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export default function Emergencia({ navigation }) {
  const insets = useSafeAreaInsets();

  const voltar = () => {
    if (navigation?.canGoBack?.()) navigation.goBack();
  };

  const pedirAjuda = () => {
    const hora = horaAtual();
    // TODO: avisar a família e enviar a localização pelo servidor (api.js)
    // Abre direto o app Telefone do aparelho, com o número já digitado.
    ligarParaSamu();
    // A tela "Ajuda pedida" fica pronta para quando a pessoa voltar da ligação.
    navigation.navigate('AjudaEnviada', { hora });
  };

  const soAvisarFamilia = () => {
    Alert.alert(
      MODO_DEMONSTRACAO ? 'Família avisada' : 'Em breve',
      MODO_DEMONSTRACAO
        ? 'Demonstração: sua família receberia o aviso agora.'
        : 'O aviso à família será ativado quando o app estiver ligado ao servidor.'
    );
    // TODO: chamar o servidor para avisar só a família
  };

  return (
    <View style={[estilos.tela, { paddingTop: insets.top + 12 }]}>
      {/* Cabeçalho */}
      <View style={estilos.cabecalho}>
        <Pressable
          onPress={voltar}
          style={estilos.botaoVoltar}
          accessibilityRole="button"
          accessibilityLabel="Voltar"
        >
          <Ionicons name="chevron-back" size={22} color={COR.texto} />
        </Pressable>
        <Text style={estilos.rotulo}>EMERGÊNCIA</Text>
      </View>

      {/* Tela inteira, tudo centralizado */}
      <View style={estilos.centro}>
        <Text style={estilos.titulo}>Precisa de ajuda?</Text>
        <Text style={estilos.subtitulo}>Toque no botão. Você ainda poderá cancelar.</Text>

        <View style={estilos.areaBotao}>
          <View style={estilos.anelExterno} />
          <View style={estilos.anelMedio} />
          <Pressable
            onPress={pedirAjuda}
            style={estilos.botaoAjuda}
            accessibilityRole="button"
            accessibilityLabel="Pedir ajuda ao SAMU 192 e avisar a família"
          >
            <Ionicons name="call" size={24} color={COR.branco} />
            <Text style={estilos.textoBotaoAjuda}>Pedir ajuda</Text>
            <Text style={estilos.subtextoBotaoAjuda}>SAMU 192{'\n'}e sua família</Text>
          </Pressable>
        </View>

        <Pressable
          onPress={soAvisarFamilia}
          style={estilos.botaoContorno}
          accessibilityRole="button"
          accessibilityLabel="Só avisar minha família"
        >
          <Ionicons name="people-outline" size={20} color={COR.vermelho} />
          <Text style={estilos.textoContorno}>Só avisar minha família</Text>
        </Pressable>
      </View>
    </View>
  );
}