import { useCallback, useRef, useState } from 'react';
import { View, Text, Pressable, ScrollView, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useAlturaBarra } from '../../components/BarraInferior';
import { api } from '../../services/api';
import { estilos, COR, TONS } from '../../styles/usuario/humorStyles';
import { HUMORES } from '../../utils/humores';

// "Como você está hoje?": a resposta vai para o servidor e aparece no painel da família.
export default function HumorDoDia({ navigation }) {
  const insets = useSafeAreaInsets();
  const alturaBarra = useAlturaBarra();
  const [selecionado, setSelecionado] = useState(null);

  const [enviado, setEnviado] = useState(''); // texto de confirmação
  const enviando = useRef(false); // ignora toques repetidos
  const aberta = useRef(false);
  const temporizador = useRef(null);

  // Cada vez que a tela abre, começa sem nada escolhido
  useFocusEffect(
    useCallback(() => {
      aberta.current = true;
      enviando.current = false;
      setSelecionado(null);
      setEnviado('');
      return () => {
        aberta.current = false;
        clearTimeout(temporizador.current);
      };
    }, [])
  );

  const voltar = () => {
    if (navigation?.canGoBack?.()) navigation.goBack();
  };

  const escolher = async (opcao) => {
    if (enviando.current) return;
    enviando.current = true;
    setSelecionado(opcao.id);

    // Quem precisa de ajuda vai direto para a Emergência, sem esperar a internet
    if (opcao.id === 'preciso_ajuda') {
      api.enviarHumor(opcao.id);
      navigation.navigate('Emergencia');
      return;
    }

    const resposta = await api.enviarHumor(opcao.id);
    if (!aberta.current) return; // a pessoa já saiu da tela
    if (!resposta.ok) {
      enviando.current = false;
      setSelecionado(null);
      Alert.alert('Sua resposta não foi enviada', resposta.erro);
      return;
    }
    setEnviado(resposta.familiares > 0 ? 'Pronto! Enviado para sua família.' : 'Pronto! Resposta salva.');
    temporizador.current = setTimeout(() => navigation.navigate('Início'), 1500);
  };

  const pular = () => navigation.navigate('Início');

  return (
    <View style={[estilos.tela, { paddingTop: insets.top + 12 }]}>
      <ScrollView
        contentContainerStyle={[estilos.conteudo, { paddingBottom: alturaBarra + 40 }]}
        showsVerticalScrollIndicator={false}
      >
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
          <View style={{ flex: 1 }}>
            <Text style={estilos.rotulo}>CHECK-IN DO DIA</Text>
            <Text style={estilos.titulo}>Como você está hoje?</Text>
          </View>
        </View>

        <Text style={[estilos.subtitulo, !!enviado && estilos.enviado]} accessibilityLiveRegion="polite">
          {enviado || 'Um toque basta. Sua família gosta de saber como você está.'}
        </Text>

        {/* Opções */}
        {HUMORES.map((opcao) => {
          const tom = TONS[opcao.tom];
          return (
            <Pressable
              key={opcao.id}
              onPress={() => escolher(opcao)}
              style={[estilos.opcao, selecionado === opcao.id && estilos.opcaoSelecionada]}
              accessibilityRole="button"
              accessibilityLabel={opcao.texto}
            >
              <View style={[estilos.circuloIcone, { backgroundColor: tom.fundo }]}>
                <MaterialCommunityIcons name={opcao.icone} size={26} color={tom.icone} />
              </View>
              <Text style={estilos.textoOpcao}>{opcao.texto}</Text>
            </Pressable>
          );
        })}

        <Pressable
          onPress={pular}
          style={estilos.botaoPular}
          accessibilityRole="button"
          accessibilityLabel="Pular por hoje"
        >
          <Text style={estilos.textoPular}>Pular por hoje</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}
